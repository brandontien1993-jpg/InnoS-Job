"use client";

import Image from "next/image";

const SystemInitializingOverlay = () => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950">
      {/* Subtle radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.06)_0%,transparent_60%)]" />

      <div className="relative flex flex-col items-center gap-8">
        {/* Logo with pulse ring */}
        <div className="relative flex items-center justify-center">
          {/* Outer orbit ring */}
          <div className="absolute h-28 w-28 rounded-full border border-cyan-500/20 animate-[spin_6s_linear_infinite]">
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
          </div>
          {/* Inner pulse */}
          <div className="absolute h-20 w-20 rounded-full bg-cyan-500/5 animate-[pulse_2s_ease-in-out_infinite]" />
          {/* Logo */}
          <Image
            src="/images/logo.png"
            alt="INNOS"
            width={100}
            height={30}
            className="brightness-0 invert relative z-10"
            priority
          />
        </div>

        {/* Progress bar */}
        <div className="w-48 space-y-3">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-full origin-left animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent" />
          </div>
          <p className="text-center text-xs font-medium tracking-[0.25em] text-slate-500 uppercase">
            Loading
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes loading {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  );
};

export default SystemInitializingOverlay;
