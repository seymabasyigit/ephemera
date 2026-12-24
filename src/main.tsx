import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/index.css";
import { Site } from "@/components/shell/site";

createRoot(document.getElementById("root")!).render(<StrictMode><Site /></StrictMode>);
