import {
  AnalysisTextLinkIcon,
  BrowserIcon,
  Calendar03Icon,
  Certificate01Icon,
  CodeIcon,
  CodeSquareIcon,
  CommandIcon,
  DocumentCodeIcon,
  DocumentValidationIcon,
  FileZipIcon,
  FingerPrintIcon,
  GridTableIcon,
  Image01Icon,
  ImageCompositionIcon,
  Key01Icon,
  LicenseIcon,
  Link01Icon,
  LockIcon,
  NoteEditIcon,
  PaintBoardIcon,
  PaintBrush01Icon,
  Pdf01Icon,
  PercentIcon,
  QrCodeIcon,
  ReactIcon,
  SourceCodeIcon,
  StarIcon,
  Table01Icon,
  TextAlignLeftIcon,
  TextIcon,
  TextWrapIcon,
  Time01Icon,
} from "@hugeicons/core-free-icons";

export interface NavItem {
  href: string;
  icon: typeof CodeSquareIcon;
  title: string;
}

export const navItems: NavItem[] = [
  {
    title: "Cron Parser",
    href: "/cron-parser",
    icon: Time01Icon,
  },
  {
    title: "Keycode",
    href: "/keycode",
    icon: CommandIcon,
  },
  {
    title: "Regex Tester",
    href: "/regex-tester",
    icon: TextIcon,
  },
  {
    title: "Diff Viewer",
    href: "/diff-viewer",
    icon: TextWrapIcon,
  },
  {
    title: "String Case",
    href: "/string-case-converter",
    icon: TextAlignLeftIcon,
  },
  {
    title: "URL Parser",
    href: "/url-parser",
    icon: Link01Icon,
  },
  {
    title: "URL Encoder",
    href: "/url-encoder",
    icon: PercentIcon,
  },
  {
    title: "Base64",
    href: "/base64",
    icon: Key01Icon,
  },
  {
    title: "JWT",
    href: "/jwt",
    icon: LicenseIcon,
  },
  {
    title: "Certificate Parser",
    href: "/certificate-parser",
    icon: Certificate01Icon,
  },
  {
    title: "UUID / ULID",
    href: "/uuid-generator",
    icon: FingerPrintIcon,
  },
  {
    title: "Hash Generator",
    href: "/hash-generator",
    icon: LockIcon,
  },
  {
    title: "HTML Entities Encode/Decode",
    href: "/html-entities",
    icon: CodeSquareIcon,
  },
  {
    title: "HTML Symbols",
    href: "/html-symbols",
    icon: StarIcon,
  },
  {
    title: "JSON Formatter",
    href: "/json-formatter",
    icon: CodeIcon,
  },
  {
    title: "JSON Schema",
    href: "/json-schema-validator",
    icon: DocumentValidationIcon,
  },
  {
    title: "JSON / YAML",
    href: "/json-to-yaml",
    icon: SourceCodeIcon,
  },
  {
    title: "JSON / CSV",
    href: "/json-csv",
    icon: GridTableIcon,
  },
  {
    title: "CSV to Markdown",
    href: "/csv-to-markdown",
    icon: Table01Icon,
  },
  {
    title: "CSV File Splitter",
    href: "/csv-file-splitter",
    icon: FileZipIcon,
  },
  {
    title: "Color Converter",
    href: "/color-converter",
    icon: PaintBoardIcon,
  },
  {
    title: "Unix Time",
    href: "/unix-time-converter",
    icon: Calendar03Icon,
  },
  {
    title: "Markdown Preview",
    href: "/markdown-preview",
    icon: NoteEditIcon,
  },
  {
    title: "PDF to Markdown",
    href: "/pdf-to-markdown",
    icon: Pdf01Icon,
  },
  {
    title: "QR Code",
    href: "/qr-code",
    icon: QrCodeIcon,
  },
  {
    title: "HTML Preview",
    href: "/html-preview",
    icon: BrowserIcon,
  },
  {
    title: "Word Counter",
    href: "/word-counter",
    icon: AnalysisTextLinkIcon,
  },
  {
    title: "Image Compressor",
    href: "/image-compressor",
    icon: Image01Icon,
  },
  {
    title: "Favicon Maker",
    href: "/favicon-maker",
    icon: ImageCompositionIcon,
  },
  {
    title: "SVG to CSS",
    href: "/svg-to-css",
    icon: DocumentCodeIcon,
  },
  {
    title: "SVG to JSX",
    href: "/svg-to-jsx",
    icon: ReactIcon,
  },
  {
    title: "Logo Maker",
    href: "/logo-maker",
    icon: PaintBrush01Icon,
  },
  {
    title: "ASCII Art",
    href: "/ascii-art",
    icon: TextWrapIcon,
  },
];

// Tools only (excludes Home) - used in command menu
export const toolNavItems = navItems.filter((item) => item.href !== "/");
