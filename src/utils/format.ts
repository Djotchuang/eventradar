export function formatPrice(price: number): string {
  return price === 0 ? "Free" : `${price.toLocaleString("en-US")} XAF`;
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
