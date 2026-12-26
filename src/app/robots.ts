import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/student", "/teacher", "/parent", "/setup", "/api"],
    },
    sitemap: "https://studypal.ai/sitemap.xml",
  };
}
