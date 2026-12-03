package com.sivacrackers.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Phase 7: robots.txt and sitemap.xml for search engines (demo catalogue: 12 categories, 8 brands, 48 products). */
@DisplayName("SEO files (robots.txt, sitemap.xml)")
class SeoIT extends AbstractApiIT {

    @Test
    @DisplayName("robots.txt: public, blocks admin/account/login/estimate/API, points to the sitemap")
    void robots() throws Exception {
        String body = mvc.perform(get("/robots.txt").header("Host", "shop.example.test"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/plain"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=3600")))
                .andReturn().getResponse().getContentAsString();
        assertThat(body).contains("User-agent: *", "Disallow: /admin", "Disallow: /account", "Disallow: /login",
                "Disallow: /estimate", "Disallow: /api/", "Sitemap: http://shop.example.test/sitemap.xml");
    }

    @Test
    @DisplayName("sitemap.xml: public pages + active categories/brands + products shown on the website only")
    void sitemap() throws Exception {
        long visible = jdbc.queryForObject("""
                SELECT COUNT(*) FROM products p JOIN categories c ON c.id = p.category_id JOIN brands b ON b.id = p.brand_id
                WHERE p.active AND p.visible_on_website AND c.active AND b.active""", Long.class);
        long cats = jdbc.queryForObject("SELECT COUNT(*) FROM categories WHERE active", Long.class);
        long brands = jdbc.queryForObject("SELECT COUNT(*) FROM brands WHERE active", Long.class);

        String xml = fetchSitemap();
        assertThat(xml).startsWith("<?xml").contains("<loc>http://localhost/</loc>", "<loc>http://localhost/price-list</loc>",
                "<loc>http://localhost/legal/privacy</loc>", "<loc>http://localhost/products/10cm-electric-sparklers</loc>");
        assertThat(xml).doesNotContain("/admin", "/account", "/login", "/estimate", "/api/");
        assertThat(count(xml, "<url>")).isEqualTo(11 + cats + brands + visible);

        // A product hidden from the website, or in an inactive category, disappears from the sitemap
        jdbc.update("UPDATE products SET visible_on_website = FALSE WHERE slug = '10cm-electric-sparklers'");
        try {
            assertThat(fetchSitemap()).doesNotContain("10cm-electric-sparklers").contains("<lastmod>");
        } finally {
            jdbc.update("UPDATE products SET visible_on_website = TRUE WHERE slug = '10cm-electric-sparklers'");
        }
    }

    @Test
    @DisplayName("A spoofed Host header cannot inject markup into robots.txt")
    void hostHeaderIsChecked() throws Exception {
        String body = mvc.perform(get("/robots.txt").header("Host", "evil.test\"><script>"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("<script>").contains("Sitemap: http://localhost/sitemap.xml");
    }

    private String fetchSitemap() throws Exception {
        return mvc.perform(get("/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/xml"))
                .andReturn().getResponse().getContentAsString();
    }

    private static long count(String s, String needle) {
        return (s.length() - s.replace(needle, "").length()) / needle.length();
    }
}
