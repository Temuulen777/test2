// /styleguide: the Coffee Namu design system: colors, type, shapes, components and motion,
// drawn from the site's own CSS and components.
import type { Metadata } from "next";
import { Styleguide } from "@/components/styleguide";
import "../../styleguide.css";

export const metadata: Metadata = {
  title: "Styleguide — Coffee Namu",
  robots: { index: false, follow: false },
};

export default function StyleguidePage() {
  return <Styleguide />;
}
