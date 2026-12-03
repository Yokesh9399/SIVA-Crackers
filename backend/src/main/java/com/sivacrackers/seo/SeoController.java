package com.sivacrackers.seo;

import jakarta.servlet.http.HttpServletRequest;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Search-engine files for the public website (Phase 7).
 *
 * <ul>
 *   <li>{@code /robots.txt}: everything public may be crawled; the admin, account, login and estimate pages and
 *       the API may not.</li>
 *   <li>{@code /sitemap.xml}: the public pages plus every category, brand and product that is shown on the website
 *       (active and visible – never hidden, inactive or admin data).</li>
 * </ul>
 * Absolute URLs use {@code APP_PUBLIC_SITE_URL} (e.g. {@code https://www.example.in}); when it is not set, the address
 * the request came in on is used (fine for local development).
 */
@RestController
public class SeoController {

    private static final Pattern SITE_URL = Pattern.compile("^https?://[A-Za-z0-9.-]+(:\\d+)?$");
    private static final List<String> STATIC_PAGES = List.of("/", "/products", "/categories", "/brands", "/price-list",
            "/about", "/contact", "/safety", "/legal/disclaimer", "/legal/privacy", "/legal/terms");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ISO_LOCAL_DATE;

    private final JdbcTemplate jdbc;
    private final String configuredSiteUrl;

    public SeoController(JdbcTemplate jdbc, @Value("${app.public-site-url:}") String configuredSiteUrl) {
        this.jdbc = jdbc;
        this.configuredSiteUrl = configuredSiteUrl == null ? "" : configuredSiteUrl.trim().replaceAll("/+$", "");
    }

    @GetMapping(value = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> robots(HttpServletRequest request) {
        String body = """
                User-agent: *
                Disallow: /admin
                Disallow: /account
                Disallow: /login
                Disallow: /register
                Disallow: /estimate
                Disallow: /api/

                Sitemap: %s/sitemap.xml
                """.formatted(siteUrl(request));
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic()).body(body);
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<String> sitemap(HttpServletRequest request) {
        String site = siteUrl(request);
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
                .append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        STATIC_PAGES.forEach(path -> url(xml, site + path, null));
        jdbc.query("SELECT slug, updated_at FROM categories WHERE active ORDER BY display_order, id",
                rs -> { url(xml, site + "/categories/" + rs.getString(1), day(rs.getTimestamp(2))); });
        jdbc.query("SELECT slug, updated_at FROM brands WHERE active ORDER BY display_order, id",
                rs -> { url(xml, site + "/brands/" + rs.getString(1), day(rs.getTimestamp(2))); });
        jdbc.query("""
                SELECT p.slug, p.updated_at FROM products p
                JOIN categories c ON c.id = p.category_id JOIN brands b ON b.id = p.brand_id
                WHERE p.active AND p.visible_on_website AND c.active AND b.active
                ORDER BY p.id""",
                rs -> { url(xml, site + "/products/" + rs.getString(1), day(rs.getTimestamp(2))); });
        xml.append("</urlset>\n");
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic()).body(xml.toString());
    }

    /** Slugs are limited to [a-z0-9-] by the database, so no XML escaping is needed for the paths. */
    private static void url(StringBuilder xml, String loc, String lastmod) {
        xml.append("  <url><loc>").append(loc).append("</loc>");
        if (lastmod != null) {
            xml.append("<lastmod>").append(lastmod).append("</lastmod>");
        }
        xml.append("</url>\n");
    }

    private static String day(java.sql.Timestamp t) {
        return t == null ? null : t.toInstant().atOffset(ZoneOffset.UTC).toLocalDate().format(DAY);
    }

    /** The configured public address, or scheme://host[:port] of this request (Host header checked against a strict pattern). */
    private String siteUrl(HttpServletRequest request) {
        if (!configuredSiteUrl.isEmpty()) {
            return configuredSiteUrl;
        }
        String host = request.getHeader("Host");
        String origin = request.getScheme() + "://" + (host == null ? request.getServerName() : host);
        return SITE_URL.matcher(origin).matches() ? origin : "http://localhost";
    }
}
