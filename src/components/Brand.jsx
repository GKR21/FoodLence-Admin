import React from "react";
import { ScanLine } from "lucide-react";

export default function Brand() {
  return (
    <strong className="brand">
      <ScanLine size={32} />
      <span>FoodLence</span>
    </strong>
  );
}
