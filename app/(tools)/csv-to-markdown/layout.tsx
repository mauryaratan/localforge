import type { Metadata } from "next";

const title = "CSV to Markdown Converter";
const description =
  "Paste CSV or open a file to create a Markdown table. Preview, copy, or download it locally in your browser without uploading your data.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/csv-to-markdown" },
  keywords: [
    "CSV to Markdown",
    "Markdown table generator",
    "TSV to Markdown",
    "GitHub tables",
    "LocalForge",
  ],
  openGraph: {
    title: `${title} - LocalForge`,
    description,
    url: "/csv-to-markdown",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} - LocalForge`,
    description,
  },
};

const CsvToMarkdownLayout = ({ children }: { children: React.ReactNode }) =>
  children;

export default CsvToMarkdownLayout;
