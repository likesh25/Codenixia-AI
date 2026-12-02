import { BrainCircuit, Cloud, Code2, Globe2 } from "lucide-react";

const visuals = {
  "Python Programming": {
    icon: Code2,
    accent: "border-brand-200 bg-brand-50 text-brand-700",
  },
  "Web Development": {
    icon: Globe2,
    accent: "border-[#bdd6de] bg-[#e6f0f3] text-[#245262]",
  },
  "Artificial Intelligence & Machine Learning": {
    icon: BrainCircuit,
    accent: "border-[#e7c98d] bg-[#f8e8c8] text-marigold-dark",
  },
  "Cloud Computing": {
    icon: Cloud,
    accent: "border-[#c8d6e3] bg-[#e8eef4] text-[#3f5d7a]",
  },
};

const fallback = {
  icon: Code2,
  accent: "border-brand-200 bg-brand-50 text-brand-700",
};

export function courseVisual(name) {
  return visuals[name] ?? fallback;
}
