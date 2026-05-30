import { Play, Sparkles } from "lucide-react";
import { useState } from "react";

interface Props {
  onStart: (instruction: string) => void;
  disabled?: boolean;
}

const examples = [
  "Read latest AI news and summarize the top five developments",
  "Open Amazon and find gaming laptops under 70k",
  "Login to LinkedIn and search for AI internships",
  "Download the latest PDF from a research page"
];

export default function TaskComposer({ onStart, disabled }: Props) {
  const [instruction, setInstruction] = useState(examples[0]);

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Sparkles className="h-4 w-4 text-signal" />
        <span>Task</span>
      </div>
      <textarea
        value={instruction}
        onChange={(event) => setInstruction(event.target.value)}
        className="min-h-[142px] w-full resize-none rounded-lg border border-line bg-black/25 p-3 text-sm leading-6 text-zinc-100 outline-none ring-0 transition focus:border-signal/60"
      />
      <div className="grid grid-cols-2 gap-2">
        {examples.map((example) => (
          <button key={example} onClick={() => setInstruction(example)} className="quick-pick" title={example}>
            {example}
          </button>
        ))}
      </div>
      <button
        disabled={disabled || instruction.trim().length < 3}
        onClick={() => onStart(instruction)}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-signal px-4 text-sm font-semibold text-zinc-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Play className="h-4 w-4" />
        Start
      </button>
    </section>
  );
}

