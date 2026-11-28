"use client";

import { useState, useEffect } from "react";

const AGENTS = [
  { id: "claude", label: "Claude", cmd: 'claude "viral reel on AI tools"' },
  { id: "cursor", label: "Cursor", cmd: '@viral-reels.skill.md "AI reel"' },
  { id: "any", label: "Any", cmd: 'agent run viral-reels --free-mcp' },
];

const PIPELINE_LOGS = [
  { step: "01", text: "Loaded viral-reels.skill.md + hooks", tag: "SKILL" },
  { step: "02", text: "Free ElevenLabs MCP → voice generated", tag: "FREE MCP" },
  { step: "03", text: "Synced custom SFX + beat transitions", tag: "SFX" },
  { step: "04", text: "9:16 reel ready in < 15 mins", tag: "READY" },
];

export default function AgentWorkflowTerminal() {
  const [selectedAgent, setSelectedAgent] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % PIPELINE_LOGS.length);
    }, 1400);
    return () => clearInterval(interval);
  }, [selectedAgent]);

  return (
    <div className="bg-on-background text-background border-4 border-on-background neo-shadow overflow-hidden">
      {/* Header Bar */}
      <div className="bg-primary-container text-on-background border-b-4 border-on-background px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span className="font-label-mono text-[10px] uppercase font-bold tracking-wider">
            HOW IT RUNS
          </span>
        </div>

        <div className="flex gap-1">
          {AGENTS.map((agent, idx) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                setSelectedAgent(idx);
                setActiveStep(0);
              }}
              className={`px-2 py-0.5 font-label-mono text-[9px] uppercase border-2 border-on-background transition-all cursor-pointer ${
                selectedAgent === idx
                  ? "bg-on-background text-primary-container"
                  : "bg-background text-on-background hover:bg-surface-container-high"
              }`}
            >
              {agent.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 font-label-mono text-[11px] space-y-3">
        {/* Command Pill */}
        <div className="bg-background/10 border border-background/20 px-2.5 py-2 flex items-center gap-2 text-primary-container">
          <span className="text-secondary-container font-bold select-none">$</span>
          <span className="truncate text-[10.5px]">{AGENTS[selectedAgent].cmd}</span>
        </div>

        {/* Highlighted Step Rows */}
        <div className="space-y-1.5">
          {PIPELINE_LOGS.map((log, i) => {
            const isCurrent = i === activeStep;
            const isDone = i < activeStep;
            return (
              <div
                key={log.step}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-l-2 transition-all duration-300 ${
                  isCurrent
                    ? "border-primary-container bg-background/10 text-background"
                    : isDone
                    ? "border-emerald-400/70 text-background/80"
                    : "border-background/20 text-background/35"
                }`}
              >
                <span className="truncate text-[10px]">
                  <span className="mr-1.5 opacity-60">{log.step}</span>
                  {log.text}
                </span>
                <span
                  className={`text-[8px] px-1.5 py-0.5 border shrink-0 leading-none ${
                    isCurrent
                      ? "border-primary-container text-primary-container"
                      : "border-background/25 text-background/60"
                  }`}
                >
                  {log.tag}
                </span>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-background/15 flex items-center justify-between text-[9px] text-background/60 uppercase">
          <span>FREE 11LABS MCP</span>
          <span className="text-primary-container">&lt; 15 MINS / REEL</span>
        </div>
      </div>
    </div>
  );
}
