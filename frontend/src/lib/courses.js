import { BrainCircuit, Cloud, Code2, Globe2 } from "lucide-react";

const visuals = {
  "Python Programming": {
    icon: Code2,
    gradient: "from-brand-500 to-cyan-500",
    soft: "bg-brand-50 text-brand-700",
  },
  "Web Development": {
    icon: Globe2,
    gradient: "from-violet-500 to-brand-500",
    soft: "bg-violet-50 text-violet-700",
  },
  "Artificial Intelligence & Machine Learning": {
    icon: BrainCircuit,
    gradient: "from-fuchsia-500 to-violet-600",
    soft: "bg-fuchsia-50 text-fuchsia-700",
  },
  "Cloud Computing": {
    icon: Cloud,
    gradient: "from-cyan-500 to-teal-500",
    soft: "bg-cyan-50 text-cyan-700",
  },
};

export function courseVisual(name) {
  return (
    visuals[name] ?? {
      icon: Code2,
      gradient: "from-brand-500 to-cyan-500",
      soft: "bg-brand-50 text-brand-700",
    }
  );
}
