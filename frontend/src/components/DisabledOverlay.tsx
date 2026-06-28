interface DisabledOverlayProps {
    text?: string;
}

export function DisabledOverlay({
    text = "Недоступно",
}: DisabledOverlayProps) {
    return (
        <div className="
      absolute inset-0
      z-[9999]
      flex items-center justify-center
      backdrop-blur-sm
      bg-background/40
    ">
            <div className="
        rounded-lg
        border
        bg-background
        px-6 py-3
        shadow-lg
        text-center
      ">
                {text}
            </div>
        </div>
    );
}