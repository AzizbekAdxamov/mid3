import ChatWindow from '../../components/ChatWindow';

export default function ChatPage() {
  return (
    <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 card p-6">
        <h1 className="text-2xl font-semibold mb-4">Chat va tahlillar</h1>
        <ChatWindow />
      </div>
      <div className="card p-6 space-y-4">
        <h2 className="text-xl font-semibold">Tezkor ma'lumotlar</h2>
        <p className="text-sm text-gray-600">
          Agent javob berayotganda jadval va diagrammalar shu yerda ko‘rsatiladi.
        </p>
      </div>
    </main>
  );
}
