interface Props {
  content: string;
  isMine: boolean;
  senderName: string;
  time: string;
  isSystem?: boolean;
}

export function MessageBubble({ content, isMine, senderName, time, isSystem }: Props) {
  if (isSystem) {
    return (
      <div className="text-center py-2">
        <span className="text-xs bg-[#2B3139] text-[#848E9C] px-3 py-1 rounded-full">{content}</span>
      </div>
    );
  }

  return (
    <div className={`flex mb-3 ${isMine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[70%] ${isMine ? 'order-1' : ''}`}>
        {!isMine && <div className="text-xs text-[#848E9C] mb-1 ml-1">{senderName}</div>}
        <div
          className={`px-4 py-2 rounded-xl text-sm break-words ${
            isMine
              ? 'bg-[#F0B90B] text-black rounded-br-sm'
              : 'bg-[#2B3139] text-[#EAECEF] rounded-bl-sm'
          }`}
        >
          {content}
        </div>
        <div className={`text-xs text-[#5E6673] mt-0.5 ${isMine ? 'text-right mr-1' : 'ml-1'}`}>
          {time}
        </div>
      </div>
    </div>
  );
}
