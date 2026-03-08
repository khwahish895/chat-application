import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type { ChatMessage, GroupView, ReadReceipt, PinnedMessage } from '../backend';
import type { Principal } from '@icp-sdk/core/principal';

// Direct Messages
export function useGetMessagesWithUser(otherUser: Principal | null) {
  const { actor, isFetching } = useActor();

  return useQuery<ChatMessage[]>({
    queryKey: ['messages', otherUser?.toString()],
    queryFn: async () => {
      if (!actor || !otherUser) return [];
      return actor.getMessagesWithUser(otherUser);
    },
    enabled: !!actor && !isFetching && !!otherUser,
    refetchInterval: 3000, // Poll every 3 seconds
  });
}

export function useSendMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recipient,
      content,
      replyTo,
    }: {
      recipient: Principal;
      content: string;
      replyTo: bigint | null;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.sendMessage(recipient, content, replyTo);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.recipient.toString()] });
    },
  });
}

// Groups
export function useGetUserGroups() {
  const { actor, isFetching } = useActor();

  return useQuery<bigint[]>({
    queryKey: ['userGroups'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getUserGroups();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
  });
}

export function useGetGroupInfo(groupId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupView | null>({
    queryKey: ['groupInfo', groupId?.toString()],
    queryFn: async () => {
      if (!actor || groupId === null) return null;
      return actor.getGroupInfo(groupId);
    },
    enabled: !!actor && !isFetching && groupId !== null,
  });
}

export function useGetGroupMessages(groupId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<ChatMessage[]>({
    queryKey: ['groupMessages', groupId?.toString()],
    queryFn: async () => {
      if (!actor || groupId === null) return [];
      return actor.getGroupMessages(groupId);
    },
    enabled: !!actor && !isFetching && groupId !== null,
    refetchInterval: 3000,
  });
}

export function useCreateGroup() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      name,
      icon,
      members,
    }: {
      name: string;
      icon: string;
      members: Principal[];
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createGroup(name, icon, members);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userGroups'] });
    },
  });
}

export function useSendGroupMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      content,
      replyTo,
    }: {
      groupId: bigint;
      content: string;
      replyTo: bigint | null;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.sendGroupMessage(groupId, content, replyTo);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['groupMessages', variables.groupId.toString()] });
    },
  });
}

export function useAddGroupMember() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, newMember }: { groupId: bigint; newMember: Principal }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addGroupMember(groupId, newMember);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['groupInfo', variables.groupId.toString()] });
    },
  });
}

export function useRemoveGroupMember() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, member }: { groupId: bigint; member: Principal }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.removeGroupMember(groupId, member);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['groupInfo', variables.groupId.toString()] });
    },
  });
}

// Message Actions
export function useEditMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      messageId,
      newContent,
      chatPartner,
      groupId,
    }: {
      messageId: bigint;
      newContent: string;
      chatPartner: Principal | null;
      groupId: bigint | null;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.editMessage(messageId, newContent, chatPartner, groupId);
    },
    onSuccess: (_, variables) => {
      if (variables.chatPartner) {
        queryClient.invalidateQueries({ queryKey: ['messages', variables.chatPartner.toString()] });
      }
      if (variables.groupId !== null) {
        queryClient.invalidateQueries({ queryKey: ['groupMessages', variables.groupId.toString()] });
      }
    },
  });
}

export function useDeleteMessageForSelf() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId }: { messageId: bigint }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteMessageForSelf(messageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['groupMessages'] });
    },
  });
}

export function useDeleteMessageForEveryone() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      messageId,
      chatPartner,
      groupId,
    }: {
      messageId: bigint;
      chatPartner: Principal | null;
      groupId: bigint | null;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteMessageForEveryone(messageId, chatPartner, groupId);
    },
    onSuccess: (_, variables) => {
      if (variables.chatPartner) {
        queryClient.invalidateQueries({ queryKey: ['messages', variables.chatPartner.toString()] });
      }
      if (variables.groupId !== null) {
        queryClient.invalidateQueries({ queryKey: ['groupMessages', variables.groupId.toString()] });
      }
    },
  });
}

// Pinned Messages
export function useGetPinnedMessages() {
  const { actor, isFetching } = useActor();

  return useQuery<PinnedMessage[]>({
    queryKey: ['pinnedMessages'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPinnedMessages();
    },
    enabled: !!actor && !isFetching,
  });
}

export function usePinMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, chatOrGroupId }: { messageId: bigint; chatOrGroupId: string }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.pinMessage(messageId, chatOrGroupId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pinnedMessages'] });
    },
  });
}

export function useUnpinMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, chatOrGroupId }: { messageId: bigint; chatOrGroupId: string }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.unpinMessage(messageId, chatOrGroupId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pinnedMessages'] });
    },
  });
}

// Read Receipts
export function useGetReadReceipts(chatOrGroupId: string | null) {
  const { actor, isFetching } = useActor();

  return useQuery<ReadReceipt[]>({
    queryKey: ['readReceipts', chatOrGroupId],
    queryFn: async () => {
      if (!actor || !chatOrGroupId) return [];
      return actor.getReadReceipts(chatOrGroupId);
    },
    enabled: !!actor && !isFetching && !!chatOrGroupId,
    refetchInterval: 5000,
  });
}

export function useUpdateReadReceipt() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      chatOrGroupId,
      lastReadMessageId,
    }: {
      chatOrGroupId: string;
      lastReadMessageId: bigint;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateReadReceipt(chatOrGroupId, lastReadMessageId);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['readReceipts', variables.chatOrGroupId] });
    },
  });
}

// User Profile Lookup
export function useGetUserProfile(user: Principal | null) {
  const { actor, isFetching } = useActor();

  return useQuery<any>({
    queryKey: ['userProfile', user?.toString()],
    queryFn: async () => {
      if (!actor || !user) return null;
      return actor.getUserProfile(user);
    },
    enabled: !!actor && !isFetching && !!user,
  });
}
