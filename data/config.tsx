import { NextSeoProps } from "next-seo";
import { FiCheck } from "react-icons/fi";
import { Logo } from "./logo";

const siteConfig = {
  logo: Logo,
  seo: {
    title: "Axcalon",
    description: "Offensive AI for finding zero-days in code and infrastructure",
  } as NextSeoProps,
  termsUrl: "#",
  privacyUrl: "https://docs.xcalon.ai/privacy-policy",
  header: {
    links: [
      {
        id: "features",
        label: "Features",
      },
      // {
      //   id: "faq",
      //   label: "FAQ",
      // },
      {
        label: "Docs",
        href: "https://docs.xcalon.ai/",
      },
      {
        id: "contact",
        label: "Contact",
      },
      {
        label: "Login",
        href: "https://dashboard.xcalon.ai/auth/login",
        variant: "primary",
      },
    ],
  },
  footer: {
    copyright: <>AXCALON © {new Date().getFullYear()} - All rights reserved</>,
    links: [
      {
        href: "mailto:info@xcalon.ai",
        label: "Contact",
      },
      {
        href: "https://discord.com/invite/NC9XxWvcjX",
        label: "Discord",
      },
      {
        href: "https://docs.xcalon.ai/privacy-policy",
        label: "Privacy",
      },
    ],
  },
  signup: {
    title: "Start building with Saas UI",
    features: [
      {
        icon: FiCheck,
        title: "Accessible",
        description: "All components strictly follow WAI-ARIA standards.",
      },
      {
        icon: FiCheck,
        title: "Themable",
        description:
          "Fully customize all components to your brand with theme support and style props.",
      },
      {
        icon: FiCheck,
        title: "Composable",
        description:
          "Compose components to fit your needs and mix them together to create new ones.",
      },
      {
        icon: FiCheck,
        title: "Productive",
        description:
          "Designed to reduce boilerplate and fully typed, build your product at speed.",
      },
    ],
  },
};

export default siteConfig;
