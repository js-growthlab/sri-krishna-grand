(() => {
  const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const params = new URLSearchParams(location.search);
  const slug = params.get("slug");
  const loading = document.getElementById("postLoading");
  const article = document.getElementById("postArticle");
  const errorBox = document.getElementById("postError");

  const safe = value => String(value || "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[ch]));

  async function loadPost() {
    if (!slug) return showError();
    try {
      const { data, error } = await client.from("blogs")
        .select("title,slug,excerpt,content,featured_image_url,seo_title,meta_description,published_at,status")
        .eq("slug", slug).ilike("status", "published").single();
      if (error || !data) return showError();

      document.title = `${data.seo_title || data.title} | Sri Krishna Grand`;
      if (data.meta_description) {
        let meta = document.querySelector('meta[name="description"]');
        if (meta) meta.content = data.meta_description;
      }
      document.getElementById("postDate").textContent = data.published_at
        ? new Date(data.published_at).toLocaleDateString("en-IN", {day:"numeric",month:"long",year:"numeric"})
        : "SRI KRISHNA GRAND JOURNAL";
      document.getElementById("postTitle").textContent = data.title;
      document.getElementById("postExcerpt").textContent = data.excerpt || "";
      const cover = document.getElementById("postImage");
      if (data.featured_image_url) {
        cover.src = data.featured_image_url;
        cover.alt = data.title;
      } else {
        cover.hidden = true;
      }
      // Blog editor stores formatted HTML. Content is inserted as editor-authored HTML.
      document.getElementById("postContent").innerHTML = data.content || "";
      loading.hidden = true;
      article.hidden = false;
    } catch (err) {
      console.error("Story load error:", err);
      showError();
    }
  }
  function showError() {
    loading.hidden = true;
    errorBox.hidden = false;
  }
  document.getElementById("year").textContent = new Date().getFullYear();
  loadPost();
})();
