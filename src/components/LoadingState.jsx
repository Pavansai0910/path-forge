function LoadingState({ message = "Generating your roadmap..." }) {
  return (
    <div className="pf-panel flex items-center gap-3 rounded-xl p-4 text-sm text-slate-300">
      <span className="h-2 w-2 animate-pulse rounded-full bg-teal-300" />
      <span>{message}</span>
    </div>
  );
}

export default LoadingState;