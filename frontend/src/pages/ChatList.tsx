import { useState, useMemo } from 'react';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetCallerUserProfile } from '../hooks/useCurrentUserProfile';
import { useGetUserGroups, useGetGroupInfo } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Search, Plus, Settings, Users, MessageSquare } from 'lucide-react';
import ChatView from './ChatView';
import GroupChatView from './GroupChatView';
import SettingsPage from './Settings';
import GroupCreate from './GroupCreate';
import UserDirectorySheet from '../components/chat/UserDirectorySheet';
import { Principal } from '@icp-sdk/core/principal';

type ViewType = 'list' | 'chat' | 'group' | 'settings';

// Helper component to fetch group info
function GroupInfoFetcher({ groupId }: { groupId: bigint }) {
  useGetGroupInfo(groupId);
  return null;
}

export default function ChatList() {
  const { identity } = useInternetIdentity();
  const { data: userProfile } = useGetCallerUserProfile();
  const { data: groupIds = [] } = useGetUserGroups();

  const [view, setView] = useState<ViewType>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Principal | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<bigint | null>(null);
  const [showGroupCreate, setShowGroupCreate] = useState(false);
  const [showUserDirectory, setShowUserDirectory] = useState(false);

  // Fetch all group info at the top level
  const groupInfoQueries = groupIds.map((id) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useGetGroupInfo(id);
  });

  const groups = useMemo(() => {
    return groupInfoQueries
      .map((q, index) => ({ data: q.data, id: groupIds[index] }))
      .filter((g) => g.data !== null)
      .map((g) => ({ ...g.data!, id: g.id }));
  }, [groupInfoQueries, groupIds]);

  // Get recent chats from localStorage
  const recentChats = useMemo(() => {
    const stored = localStorage.getItem('recent_chats');
    if (!stored) return [];
    try {
      return JSON.parse(stored) as { principal: string; timestamp: number }[];
    } catch {
      return [];
    }
  }, []);

  const filteredChats = useMemo(() => {
    let chats = [...recentChats];

    if (searchQuery) {
      chats = chats.filter((chat) => chat.principal.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    return chats.sort((a, b) => b.timestamp - a.timestamp);
  }, [recentChats, searchQuery]);

  const filteredGroups = useMemo(() => {
    let filtered = [...groups];

    if (searchQuery) {
      filtered = filtered.filter((g) => g.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    return filtered;
  }, [groups, searchQuery]);

  const handleChatSelect = (principal: Principal) => {
    setSelectedChat(principal);
    setView('chat');

    // Update recent chats
    const updated = [
      { principal: principal.toString(), timestamp: Date.now() },
      ...recentChats.filter((c) => c.principal !== principal.toString()),
    ].slice(0, 50);
    localStorage.setItem('recent_chats', JSON.stringify(updated));
  };

  const handleGroupSelect = (groupId: bigint) => {
    setSelectedGroup(groupId);
    setView('group');
  };

  const handleBack = () => {
    setView('list');
    setSelectedChat(null);
    setSelectedGroup(null);
  };

  if (view === 'chat' && selectedChat) {
    return <ChatView otherUser={selectedChat} onBack={handleBack} />;
  }

  if (view === 'group' && selectedGroup !== null) {
    return <GroupChatView groupId={selectedGroup} onBack={handleBack} />;
  }

  if (view === 'settings') {
    return <SettingsPage onBack={handleBack} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card border-b border-border shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10 border-2 border-blue-600">
              <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white font-semibold">
                {userProfile?.username.charAt(0).toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-xl font-bold">Chats</h1>
              <p className="text-xs text-muted-foreground">{userProfile?.username || 'User'}</p>
            </div>
          </div>

          <Button variant="ghost" size="icon" onClick={() => setView('settings')}>
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        {/* Search */}
        <div className="px-4 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="pl-10"
            />
          </div>
        </div>
      </header>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredGroups.length === 0 && filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <MessageSquare className="h-16 w-16 text-muted-foreground/50" />
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">No conversations yet</h3>
              <p className="text-sm text-muted-foreground">Start a new chat or create a group</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredGroups.map((group) => (
              <button
                key={group.id.toString()}
                onClick={() => handleGroupSelect(group.id)}
                className="w-full flex items-center space-x-3 p-4 hover:bg-accent transition-colors"
              >
                <div
                  className="w-12 h-12 rounded-full shrink-0"
                  style={{
                    backgroundImage: 'url(/assets/generated/group-icon-set.dim_1024x1024.png)',
                    backgroundSize: '400%',
                    backgroundPosition: `${(parseInt(group.icon) % 4) * 33.33}% ${Math.floor(parseInt(group.icon) / 4) * 33.33}%`,
                  }}
                />
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold truncate">{group.name}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {group.members.length} members
                  </p>
                </div>
              </button>
            ))}

            {filteredChats.map((chat) => (
              <button
                key={chat.principal}
                onClick={() => handleChatSelect(Principal.fromText(chat.principal))}
                className="w-full flex items-center space-x-3 p-4 hover:bg-accent transition-colors"
              >
                <Avatar className="h-12 w-12 shrink-0">
                  <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white">
                    {chat.principal.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left min-w-0">
                  <h3 className="font-semibold truncate">{chat.principal.substring(0, 12)}...</h3>
                  <p className="text-sm text-muted-foreground truncate">Tap to open chat</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-3">
        <Button
          size="icon"
          className="h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          onClick={() => setShowGroupCreate(true)}
        >
          <Users className="h-6 w-6" />
        </Button>

        <Button
          size="icon"
          className="h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          onClick={() => setShowUserDirectory(true)}
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>

      {/* Group Create Sheet */}
      <Sheet open={showGroupCreate} onOpenChange={setShowGroupCreate}>
        <SheetContent side="bottom" className="h-[90vh]">
          <GroupCreate onClose={() => setShowGroupCreate(false)} />
        </SheetContent>
      </Sheet>

      {/* User Directory Sheet */}
      <UserDirectorySheet
        open={showUserDirectory}
        onClose={() => setShowUserDirectory(false)}
        onSelectUser={handleChatSelect}
      />
    </div>
  );
}
