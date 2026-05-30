import { Cpu, Eye, MonitorOff } from "lucide-react";
import type { ProviderOption } from "../types";

interface Props {
  providers: ProviderOption[];
  selectedProvider: string;
  selectedModel: string;
  selectedProviderData?: ProviderOption;
  vision: "auto" | boolean;
  headless: boolean;
  onProviderChange: (provider: string) => void;
  onModelChange: (model: string) => void;
  onVisionChange: (vision: "auto" | boolean) => void;
  onHeadlessChange: (headless: boolean) => void;
}

export default function ModelSelector({
  providers,
  selectedProvider,
  selectedModel,
  selectedProviderData,
  vision,
  headless,
  onProviderChange,
  onModelChange,
  onVisionChange,
  onHeadlessChange
}: Props) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Cpu className="h-4 w-4 text-amberline" />
        <span>Model</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select value={selectedProvider} onChange={(event) => onProviderChange(event.target.value)} className="field">
          {providers.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.label}
            </option>
          ))}
        </select>
        <select value={selectedModel} onChange={(event) => onModelChange(event.target.value)} className="field">
          {(selectedProviderData?.models ?? [selectedModel]).map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-[1fr_170px] gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onVisionChange("auto")}
            className={vision === "auto" ? "toggle active" : "toggle"}
          >
            <Eye className="h-4 w-4" />
            <span>Auto</span>
          </button>
          <button
            onClick={() => onVisionChange(true)}
            className={vision === true ? "toggle active" : "toggle"}
          >
            <Eye className="h-4 w-4" />
            <span>On</span>
          </button>
          <button
            onClick={() => onVisionChange(false)}
            className={vision === false ? "toggle active" : "toggle"}
          >
            <Eye className="h-4 w-4" />
            <span>Off</span>
          </button>
        </div>
        <button
          title="Headless"
          onClick={() => onHeadlessChange(!headless)}
          className={headless ? "toggle active" : "toggle"}
        >
          <MonitorOff className="h-4 w-4" />
          <span>{headless ? "Headless" : "Visible"}</span>
        </button>
      </div>
    </section>
  );
}

