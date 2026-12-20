export function ownerId(item) {
  return item?.authorId || item?.createdById || item?.uploadedById || item?.uid || null;
}

export const COLLECTION = {
  update: "coursePosts",
  class: "classEvents",
  material: "documents",
};

export function withDividers(messages, senderOf) {
  const rows = [];
  let previousDay = "";
  let previousSender = "";

  messages.forEach((message, index) => {
    const at = message.at ? new Date(message.at) : null;
    const day = at && !Number.isNaN(at.getTime())
      ? at.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" })
      : "";
    if (day && day !== previousDay) {
      rows.push({ divider: true, key: `day-${day}-${index}`, label: day });
      previousDay = day;
    }

    const sender = senderOf(message);
    const lastOfRun = index === messages.length - 1
      || senderOf(messages[index + 1]) !== sender
      || `${messages[index + 1].kind}` !== `${message.kind}`;
    rows.push({ ...message, key: `${message.kind}-${message.id}`, lastOfRun, sender });
    previousSender = sender;
  });

  return rows;
}
