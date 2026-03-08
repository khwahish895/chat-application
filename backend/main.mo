import Map "mo:core/Map";
import Text "mo:core/Text";
import Iter "mo:core/Iter";
import List "mo:core/List";
import Time "mo:core/Time";
import Set "mo:core/Set";
import Order "mo:core/Order";
import Nat "mo:core/Nat";
import Array "mo:core/Array";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type UserProfile = {
    username : Text;
    status : Text;
    avatar : Text;
    showReadReceipts : Bool;
    showLastSeen : Bool;
  };

  type ChatMessage = {
    id : Nat;
    sender : Principal;
    content : Text;
    timestamp : Time.Time;
    edited : Bool;
    replyTo : ?Nat;
    deletedForEveryone : Bool;
  };

  type Group = {
    name : Text;
    icon : Text;
    creator : Principal;
    members : Set.Set<Principal>;
    lastMessageId : Nat;
  };

  type GroupView = {
    name : Text;
    icon : Text;
    creator : Principal;
    members : [Principal];
    lastMessageId : Nat;
  };

  type MessageDeletion = {
    messageId : Nat;
    deletedBy : Principal;
  };

  type PinnedMessage = {
    messageId : Nat;
    chatOrGroupId : Text;
  };

  type ReadReceipt = {
    user : Principal;
    lastReadMessageId : Nat;
    lastReadTime : Time.Time;
  };

  module ChatMessage {
    public func compare(a : ChatMessage, b : ChatMessage) : Order.Order {
      Nat.compare(a.id, b.id);
    };
  };

  module PinnedMessage {
    public func compare(a : PinnedMessage, b : PinnedMessage) : Order.Order {
      switch (Nat.compare(a.messageId, b.messageId)) {
        case (#less) { #less };
        case (#greater) { #greater };
        case (#equal) { Text.compare(a.chatOrGroupId, b.chatOrGroupId) };
      };
    };
  };

  let userProfiles = Map.empty<Principal, UserProfile>();
  let messages = Map.empty<Principal, Map.Map<Principal, List.List<ChatMessage>>>();
  let groups = Map.empty<Nat, Group>();
  let groupMessages = Map.empty<Nat, List.List<ChatMessage>>();
  let groupMemberships = Map.empty<Principal, Set.Set<Nat>>();
  let deletedMessages = Map.empty<Principal, Set.Set<Nat>>();
  let pinnedMessages = Map.empty<Principal, Set.Set<PinnedMessage>>();
  let readReceipts = Map.empty<Text, Map.Map<Principal, ReadReceipt>>();
  var nextGroupId = 0;
  var nextMessageId = 0;

  // Helper function to check if two users share any groups
  private func shareGroup(user1 : Principal, user2 : Principal) : Bool {
    let groups1 = switch (groupMemberships.get(user1)) {
      case (null) { return false };
      case (?g) { g };
    };
    let groups2 = switch (groupMemberships.get(user2)) {
      case (null) { return false };
      case (?g) { g };
    };

    for (groupId in groups1.toArray().values()) {
      if (groups2.contains(groupId)) {
        return true;
      };
    };
    false;
  };

  // Helper function to check if user is group member
  private func isGroupMember(groupId : Nat, user : Principal) : Bool {
    switch (groups.get(groupId)) {
      case (null) { false };
      case (?group) { group.members.contains(user) };
    };
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };

    // Allow viewing own profile, admin access, or if users share a group
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller) and not shareGroup(caller, user)) {
      Runtime.trap("Unauthorized: Can only view profiles of users in your groups");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public shared ({ caller }) func sendMessage(recipient : Principal, content : Text, replyTo : ?Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can send messages");
    };

    // Verify recipient is a valid user
    if (not AccessControl.hasPermission(accessControlState, recipient, #user)) {
      Runtime.trap("Invalid recipient: User does not exist");
    };

    let message : ChatMessage = {
      id = nextMessageId;
      sender = caller;
      content;
      timestamp = Time.now();
      edited = false;
      replyTo;
      deletedForEveryone = false;
    };

    // Store in sender's outbox
    let senderConv = switch (messages.get(caller)) {
      case (null) {
        let newMap = Map.empty<Principal, List.List<ChatMessage>>();
        messages.add(caller, newMap);
        newMap;
      };
      case (?m) { m };
    };

    let senderMsgList = switch (senderConv.get(recipient)) {
      case (null) {
        let newList = List.empty<ChatMessage>();
        senderConv.add(recipient, newList);
        newList;
      };
      case (?l) { l };
    };

    senderMsgList.add(message);

    // Store in recipient's inbox
    let recipientConv = switch (messages.get(recipient)) {
      case (null) {
        let newMap = Map.empty<Principal, List.List<ChatMessage>>();
        messages.add(recipient, newMap);
        newMap;
      };
      case (?m) { m };
    };

    let recipientMsgList = switch (recipientConv.get(caller)) {
      case (null) {
        let newList = List.empty<ChatMessage>();
        recipientConv.add(caller, newList);
        newList;
      };
      case (?l) { l };
    };

    recipientMsgList.add(message);
    nextMessageId += 1;
  };

  public query ({ caller }) func getMessagesWithUser(other : Principal) : async [ChatMessage] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view messages");
    };

    let deletedSet = switch (deletedMessages.get(caller)) {
      case (null) { Set.empty<Nat>() };
      case (?s) { s };
    };

    switch (messages.get(caller)) {
      case (null) { [] };
      case (?conv) {
        switch (conv.get(other)) {
          case (null) { [] };
          case (?msgList) {
            let filtered = msgList.toArray().filter(func(msg : ChatMessage) : Bool {
              not msg.deletedForEveryone and not deletedSet.contains(msg.id)
            });
            filtered.sort();
          };
        };
      };
    };
  };

  public shared ({ caller }) func editMessage(messageId : Nat, newContent : Text, chatPartner : ?Principal, groupId : ?Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can edit messages");
    };

    switch (chatPartner, groupId) {
      case (?partner, null) {
        // Edit 1:1 message
        let conv = switch (messages.get(caller)) {
          case (null) { Runtime.trap("Message not found") };
          case (?c) { c };
        };

        let msgList = switch (conv.get(partner)) {
          case (null) { Runtime.trap("Message not found") };
          case (?l) { l };
        };

        var found = false;
        let updated = msgList.toArray().map(func(msg : ChatMessage) : ChatMessage {
          if (msg.id == messageId) {
            if (msg.sender != caller) {
              Runtime.trap("Unauthorized: Can only edit your own messages");
            };
            found := true;
            {
              id = msg.id;
              sender = msg.sender;
              content = newContent;
              timestamp = msg.timestamp;
              edited = true;
              replyTo = msg.replyTo;
              deletedForEveryone = msg.deletedForEveryone;
            };
          } else {
            msg;
          };
        });

        if (not found) {
          Runtime.trap("Message not found");
        };

        conv.add(partner, List.fromArray<ChatMessage>(updated));
      };
      case (null, ?gid) {
        // Edit group message
        if (not isGroupMember(gid, caller)) {
          Runtime.trap("Unauthorized: Not a member of this group");
        };

        let msgList = switch (groupMessages.get(gid)) {
          case (null) { Runtime.trap("Message not found") };
          case (?l) { l };
        };

        var found = false;
        let updated = msgList.toArray().map(func(msg : ChatMessage) : ChatMessage {
          if (msg.id == messageId) {
            if (msg.sender != caller) {
              Runtime.trap("Unauthorized: Can only edit your own messages");
            };
            found := true;
            {
              id = msg.id;
              sender = msg.sender;
              content = newContent;
              timestamp = msg.timestamp;
              edited = true;
              replyTo = msg.replyTo;
              deletedForEveryone = msg.deletedForEveryone;
            };
          } else {
            msg;
          };
        });

        if (not found) {
          Runtime.trap("Message not found");
        };

        groupMessages.add(gid, List.fromArray<ChatMessage>(updated));
      };
      case _ {
        Runtime.trap("Invalid parameters: Specify either chatPartner or groupId");
      };
    };
  };

  public shared ({ caller }) func deleteMessageForSelf(messageId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can delete messages");
    };

    let deletedSet = switch (deletedMessages.get(caller)) {
      case (null) {
        let newSet = Set.empty<Nat>();
        deletedMessages.add(caller, newSet);
        newSet;
      };
      case (?s) { s };
    };

    deletedSet.add(messageId);
  };

  public shared ({ caller }) func deleteMessageForEveryone(messageId : Nat, chatPartner : ?Principal, groupId : ?Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can delete messages");
    };

    switch (chatPartner, groupId) {
      case (?partner, null) {
        // Delete 1:1 message
        let conv = switch (messages.get(caller)) {
          case (null) { Runtime.trap("Message not found") };
          case (?c) { c };
        };

        let msgList = switch (conv.get(partner)) {
          case (null) { Runtime.trap("Message not found") };
          case (?l) { l };
        };

        var found = false;
        let updated = msgList.toArray().map(func(msg : ChatMessage) : ChatMessage {
          if (msg.id == messageId) {
            if (msg.sender != caller) {
              Runtime.trap("Unauthorized: Can only delete your own messages");
            };
            found := true;
            {
              id = msg.id;
              sender = msg.sender;
              content = msg.content;
              timestamp = msg.timestamp;
              edited = msg.edited;
              replyTo = msg.replyTo;
              deletedForEveryone = true;
            };
          } else {
            msg;
          };
        });

        if (not found) {
          Runtime.trap("Message not found");
        };

        conv.add(partner, List.fromArray<ChatMessage>(updated));

        // Also update in partner's conversation
        let partnerConv = switch (messages.get(partner)) {
          case (null) { return };
          case (?c) { c };
        };

        let partnerMsgList = switch (partnerConv.get(caller)) {
          case (null) { return };
          case (?l) { l };
        };

        let partnerUpdated = partnerMsgList.toArray().map(func(msg : ChatMessage) : ChatMessage {
          if (msg.id == messageId) {
            {
              id = msg.id;
              sender = msg.sender;
              content = msg.content;
              timestamp = msg.timestamp;
              edited = msg.edited;
              replyTo = msg.replyTo;
              deletedForEveryone = true;
            };
          } else {
            msg;
          };
        });

        partnerConv.add(caller, List.fromArray<ChatMessage>(partnerUpdated));
      };
      case (null, ?gid) {
        // Delete group message
        if (not isGroupMember(gid, caller)) {
          Runtime.trap("Unauthorized: Not a member of this group");
        };

        let msgList = switch (groupMessages.get(gid)) {
          case (null) { Runtime.trap("Message not found") };
          case (?l) { l };
        };

        var found = false;
        let updated = msgList.toArray().map(func(msg : ChatMessage) : ChatMessage {
          if (msg.id == messageId) {
            if (msg.sender != caller) {
              Runtime.trap("Unauthorized: Can only delete your own messages");
            };
            found := true;
            {
              id = msg.id;
              sender = msg.sender;
              content = msg.content;
              timestamp = msg.timestamp;
              edited = msg.edited;
              replyTo = msg.replyTo;
              deletedForEveryone = true;
            };
          } else {
            msg;
          };
        });

        if (not found) {
          Runtime.trap("Message not found");
        };

        groupMessages.add(gid, List.fromArray<ChatMessage>(updated));
      };
      case _ {
        Runtime.trap("Invalid parameters: Specify either chatPartner or groupId");
      };
    };
  };

  public shared ({ caller }) func pinMessage(messageId : Nat, chatOrGroupId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can pin messages");
    };

    let pinnedSet = switch (pinnedMessages.get(caller)) {
      case (null) {
        let newSet = Set.empty<PinnedMessage>();
        pinnedMessages.add(caller, newSet);
        newSet;
      };
      case (?s) { s };
    };

    let pin : PinnedMessage = {
      messageId;
      chatOrGroupId;
    };

    pinnedSet.add(pin);
  };

  public shared ({ caller }) func unpinMessage(messageId : Nat, chatOrGroupId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can unpin messages");
    };

    let pinnedSet = switch (pinnedMessages.get(caller)) {
      case (null) { return };
      case (?s) { s };
    };

    let pin : PinnedMessage = {
      messageId;
      chatOrGroupId;
    };

    pinnedSet.remove(pin);
  };

  public query ({ caller }) func getPinnedMessages() : async [PinnedMessage] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view pinned messages");
    };

    switch (pinnedMessages.get(caller)) {
      case (null) { [] };
      case (?s) { s.toArray() };
    };
  };

  public shared ({ caller }) func updateReadReceipt(chatOrGroupId : Text, lastReadMessageId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can update read receipts");
    };

    // Check privacy settings
    let profile = switch (userProfiles.get(caller)) {
      case (null) { return };
      case (?p) { p };
    };

    if (not profile.showReadReceipts) {
      return;
    };

    let receiptMap = switch (readReceipts.get(chatOrGroupId)) {
      case (null) {
        let newMap = Map.empty<Principal, ReadReceipt>();
        readReceipts.add(chatOrGroupId, newMap);
        newMap;
      };
      case (?m) { m };
    };

    let receipt : ReadReceipt = {
      user = caller;
      lastReadMessageId;
      lastReadTime = Time.now();
    };

    receiptMap.add(caller, receipt);
  };

  public query ({ caller }) func getReadReceipts(chatOrGroupId : Text) : async [ReadReceipt] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view read receipts");
    };

    switch (readReceipts.get(chatOrGroupId)) {
      case (null) { [] };
      case (?receiptMap) {
        let receipts = receiptMap.toArray().map(func((_, receipt) : (Principal, ReadReceipt)) : ReadReceipt {
          receipt
        });
        receipts.filter(func(receipt : ReadReceipt) : Bool {
          let userProfile = switch (userProfiles.get(receipt.user)) {
            case (null) { return false };
            case (?p) { p };
          };
          userProfile.showReadReceipts
        });
      };
    };
  };

  public shared ({ caller }) func createGroup(name : Text, icon : Text, members : [Principal]) : async Nat {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can create groups");
    };

    // Verify all members are valid users
    for (member in members.vals()) {
      if (not AccessControl.hasPermission(accessControlState, member, #user)) {
        Runtime.trap("Invalid member: All members must be valid users");
      };
    };

    let memberSet = Set.fromArray(members);
    memberSet.add(caller);

    let newGroup : Group = {
      name;
      icon;
      creator = caller;
      members = memberSet;
      lastMessageId = 0;
    };

    let groupId = nextGroupId;
    groups.add(groupId, newGroup);
    groupMessages.add(groupId, List.empty<ChatMessage>());

    // Update group memberships for all members
    for (member in memberSet.toArray().values()) {
      let memberGroups = switch (groupMemberships.get(member)) {
        case (null) {
          let newSet = Set.empty<Nat>();
          groupMemberships.add(member, newSet);
          newSet;
        };
        case (?s) { s };
      };
      memberGroups.add(groupId);
    };

    nextGroupId += 1;
    groupId;
  };

  public shared ({ caller }) func addGroupMember(groupId : Nat, newMember : Principal) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can add group members");
    };

    // Verify new member is a valid user
    if (not AccessControl.hasPermission(accessControlState, newMember, #user)) {
      Runtime.trap("Invalid member: User does not exist");
    };

    let group = switch (groups.get(groupId)) {
      case (null) { Runtime.trap("Group does not exist") };
      case (?g) { g };
    };

    // Only group creator or admin can add members
    if (caller != group.creator and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only group creator can add members");
    };

    group.members.add(newMember);

    // Update group memberships
    let memberGroups = switch (groupMemberships.get(newMember)) {
      case (null) {
        let newSet = Set.empty<Nat>();
        groupMemberships.add(newMember, newSet);
        newSet;
      };
      case (?s) { s };
    };
    memberGroups.add(groupId);
  };

  public shared ({ caller }) func removeGroupMember(groupId : Nat, member : Principal) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can remove group members");
    };

    let group = switch (groups.get(groupId)) {
      case (null) { Runtime.trap("Group does not exist") };
      case (?g) { g };
    };

    // Only group creator, admin, or the member themselves can remove
    if (caller != group.creator and caller != member and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only group creator or the member can remove members");
    };

    // Cannot remove the creator
    if (member == group.creator) {
      Runtime.trap("Cannot remove group creator");
    };

    group.members.remove(member);

    // Update group memberships
    switch (groupMemberships.get(member)) {
      case (null) {};
      case (?memberGroups) {
        memberGroups.remove(groupId);
      };
    };
  };

  public shared ({ caller }) func getGroupInfo(groupId : Nat) : async ?GroupView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view group info");
    };

    let group = switch (groups.get(groupId)) {
      case (null) { return null };
      case (?g) { g };
    };

    // Only members can view group info
    if (not group.members.contains(caller) and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only group members can view group info");
    };

    ?{
      name = group.name;
      icon = group.icon;
      creator = group.creator;
      members = group.members.toArray();
      lastMessageId = group.lastMessageId;
    };
  };

  public query ({ caller }) func getUserGroups() : async [Nat] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view their groups");
    };

    switch (groupMemberships.get(caller)) {
      case (null) { [] };
      case (?groupSet) { groupSet.toArray() };
    };
  };

  public shared ({ caller }) func sendGroupMessage(groupId : Nat, content : Text, replyTo : ?Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can send group messages");
    };

    let group = switch (groups.get(groupId)) {
      case (null) { Runtime.trap("Group does not exist") };
      case (?g) { g };
    };

    if (not group.members.contains(caller)) {
      Runtime.trap("Unauthorized: Not a member of this group");
    };

    let message : ChatMessage = {
      id = nextMessageId;
      sender = caller;
      content;
      timestamp = Time.now();
      edited = false;
      replyTo;
      deletedForEveryone = false;
    };

    let msgs = switch (groupMessages.get(groupId)) {
      case (null) { List.empty<ChatMessage>() };
      case (?l) { l };
    };

    msgs.add(message);
    groupMessages.add(groupId, msgs);
    nextMessageId += 1;
  };

  public query ({ caller }) func getGroupMessages(groupId : Nat) : async [ChatMessage] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view group messages");
    };

    let group = switch (groups.get(groupId)) {
      case (null) { Runtime.trap("Group does not exist") };
      case (?g) { g };
    };

    // Critical fix: Verify caller is a group member
    if (not group.members.contains(caller) and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only group members can view messages");
    };

    let deletedSet = switch (deletedMessages.get(caller)) {
      case (null) { Set.empty<Nat>() };
      case (?s) { s };
    };

    switch (groupMessages.get(groupId)) {
      case (null) { [] };
      case (?msgs) {
        let filtered = msgs.toArray().filter(func(msg : ChatMessage) : Bool {
          not msg.deletedForEveryone and not deletedSet.contains(msg.id)
        });
        filtered.sort();
      };
    };
  };
};
