(() => {
  const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const grid = document.getElementById("blogGrid");
  const search = document.getElementById("blogSearch");
  const empty = document.getElementById("emptyState");
  const error = document.getElementById("loadError");
  let posts = [];

  const safe = (value = "") => String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[ch]));

  const dateText = value => value ? new Date(value).toLocaleDateString("en-IN", {
    day:"numeric", month:"long", year:"numeric"
  }) : "Sri Krishna Grand Journal";

  function render(items) {
    grid.innerHTML = "";
    empty.hidden = items.length !== 0;
    if (!items.length) return;
    items.forEach((post, index) => {
      const card = document.createElement("article");
      card.className = "story-card";
      const image = post.featured_image_url || "";
      card.innerHTML = `
        <a class="story-image ${image ? "" : "no-image"}" href="blog-post.html?slug=${encodeURIComponent(post.slug)}">
          ${image ? `<img src="${safe(image)}" alt="${safe(post.title)}" loading="lazy">` : `<span> SRI KRISHNA GRAND </span>`}
          <span class="image-arrow">↗</span>
        </a>
        <div class="story-info">
          <span class="story-date">${safe(dateText(post.published_at || post.created_at))}</span>
          <h3><a href="blog-post.html?slug=${encodeURIComponent(post.slug)}">${safe(post.title)}</a></h3>
          <p>${safe(post.excerpt || "")}</p>
          <a class="read-link" href="blog-post.html?slug=${encodeURIComponent(post.slug)}">Read story <span>→</span></a>
        </div>`;
      card.style.animationDelay = `${index * 70}ms`;
      grid.appendChild(card);
    });
  }

  async function load() {
    try {
      const { data, error: queryError } = await client
        .from("blogs")
        .select("id,title,slug,excerpt,featured_image_url,published_at,created_at,status")
        .ilike("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false });
      if (queryError) throw queryError;
      posts = data || [];
      render(posts);
    } catch (err) {
      console.error("Journal load error:", err);
      grid.innerHTML = "";
      error.hidden = false;
    }
  }

  search.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();
    render(posts.filter(post =>
      `${post.title || ""} ${post.excerpt || ""}`.toLowerCase().includes(term)
    ));
  });
  document.getElementById("year").textContent = new Date().getFullYear();
  load();
})();
