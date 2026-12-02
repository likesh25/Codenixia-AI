const fallbackBootstrap = {
  page: "landing",
  csrf_token: "",
  brand_name: "TechNova Academy",
  product_name: "BizAssist AI",
  courses: [],
  admin: {
    authenticated: false,
    username: "admin",
    configured: false,
  },
};

export const bootstrap =
  typeof window !== "undefined" && window.__BOOTSTRAP__
    ? { ...fallbackBootstrap, ...window.__BOOTSTRAP__ }
    : fallbackBootstrap;
