import { AppWindowMac, CircleSlash } from "lucide-react";
import { Placeholder } from "./ui/placeholder";

export function ErrorComponent() {
  return (
    <Placeholder
      icon={<CircleSlash />}
      title="Woah!"
      description="This page crashed. Reload the page to try reloading the modules."
      className="w-full"
    />
  );
}
