// Loads current room prices and availability from Supabase for the public Rooms page.
document.addEventListener("DOMContentLoaded", async () => {
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_PUBLISHABLE_KEY) return;
  const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const { data, error } = await client.from("rooms").select("slug,price,is_active");
  if (error || !data) { console.error("Could not load room details:", error); return; }
  const roomBySlug = new Map(data.map(room => [room.slug, room]));
  document.querySelectorAll(".room-card").forEach(card => {
    const bookingLink = card.querySelector('a[href*="booking.html?room="]');
    const priceElement = card.querySelector(".price");
    const availabilityElement = card.querySelector(".availability");
    if (!bookingLink || !priceElement) return;
    const slug = new URL(bookingLink.href, window.location.href).searchParams.get("room");
    const room = roomBySlug.get(slug);
    if (!room) return;
    const amount = Number(room.price).toLocaleString("en-IN");
    priceElement.innerHTML = `₹${amount} <span>/ night</span>`;
    if (availabilityElement) availabilityElement.textContent = room.is_active ? "Available" : "Not available";
    if (!room.is_active) {
      bookingLink.textContent = "Currently Unavailable";
      bookingLink.setAttribute("aria-disabled", "true");
      bookingLink.style.pointerEvents = "none";
      bookingLink.style.opacity = "0.55";
      bookingLink.removeAttribute("href");
    } else {
      bookingLink.textContent = "Book Now";
      bookingLink.removeAttribute("aria-disabled");
      bookingLink.style.pointerEvents = "";
      bookingLink.style.opacity = "";
    }
  });
});
