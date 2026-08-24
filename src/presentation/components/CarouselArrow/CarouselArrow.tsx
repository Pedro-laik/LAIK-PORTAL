'use client'

import {
  ChevronLeft24Regular,
  ChevronRight24Regular,
} from "@fluentui/react-icons";

interface CarouselArrowProps {
  direction: "left" | "right";
  onClick: () => void;
  disabled?: boolean;
}

export const CarouselArrow = ({
  direction,
  onClick,
  disabled = false,
}: CarouselArrowProps) => {
  const Icon =
    direction === "left" ? ChevronLeft24Regular : ChevronRight24Regular;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "left" ? "Previous" : "Next"}
      className={`flex size-14 items-center justify-center rounded-xl bg-white shadow-[0px_4px_16px_rgba(0,0,0,0.08)] transition-opacity ${
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:shadow-[0px_4px_20px_rgba(0,0,0,0.12)]"
      }`}
    >
      <Icon className="text-[#1a1a1a]" />
    </button>
  );
};
