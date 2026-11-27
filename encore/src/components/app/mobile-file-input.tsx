import { useRef, useState, type InputHTMLAttributes } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Camera, Image } from "lucide-react";
import { isNativeEncore, pickNativePhoto } from "@/lib/mobile";
export function MobileFileInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const hydrated = useHydrated();
  async function choose(source: "camera" | "photos") {
    try {
      setError("");
      const file = await pickNativePhoto(source);
      if (!file || !input.current) return;
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.current.files = transfer.files;
      input.current.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      setError("Photo selection was cancelled or unavailable. You can choose a file instead.");
    }
  }
  return (
    <span className="block">
      <input {...props} ref={input} />
      {hydrated && isNativeEncore() && (
        <span className="my-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={props.disabled}
            onClick={() => void choose("camera")}
          >
            <Camera />
            Take photo
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={props.disabled}
            onClick={() => void choose("photos")}
          >
            <Image />
            Choose photo
          </Button>
        </span>
      )}
      {error && (
        <span role="status" className="block text-sm">
          {error}
        </span>
      )}
    </span>
  );
}
