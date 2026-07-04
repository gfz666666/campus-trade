import { ChatList } from '../components/chat/ChatList';

export function Messages() {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">私信</h1>
      <ChatList />
    </div>
  );
}
