import { useEffect, useState } from "preact/hooks";

type DraggableIconProps = {
  id: string;
  img: string;
  label: string;
  x: number;
  y: number;
  onMove: (id: string, x: number, y: number) => void;
  onClick?: () => void;
};

export function DraggableIcon({ id, img, label, x, y, onMove, onClick }: DraggableIconProps) {
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [tempPos, setTempPos] = useState({ x, y });
  const [isClick, setIsClick] = useState(false);

  function handleMouseDown(e: MouseEvent) {
    e.preventDefault();
    setDragging(true);
    setIsClick(true);
    setTempPos({ x, y });
    setOffset({ x: e.clientX - x, y: e.clientY - y });
  }

  function handleTouchStart(e: TouchEvent) {
    const touch = e.touches[0];
    setDragging(true);
    setIsClick(true);
    setTempPos({ x, y });
    setOffset({ x: touch.clientX - x, y: touch.clientY - y });
  }

  useEffect(() => {
    if (!dragging) return;

    function handleMouseMove(e: MouseEvent) {
      const nextX = e.clientX - offset.x;
      const nextY = e.clientY - offset.y;
      if (Math.abs(nextX - tempPos.x) > 4 || Math.abs(nextY - tempPos.y) > 4) {
        setIsClick(false);
      }
      setTempPos({ x: nextX, y: nextY });
    }

    function handleTouchMove(e: TouchEvent) {
      const touch = e.touches[0];
      const nextX = touch.clientX - offset.x;
      const nextY = touch.clientY - offset.y;
      if (Math.abs(nextX - tempPos.x) > 8 || Math.abs(nextY - tempPos.y) > 8) {
        setIsClick(false);
      }
      setTempPos({ x: nextX, y: nextY });
    }

    function handleMouseUp() {
      setDragging(false);
      if (isClick) {
        onClick?.();
      } else {
        onMove(id, tempPos.x, tempPos.y);
      }
    }

    function handleTouchEnd(e: TouchEvent) {
      // Stops the browser following the touch with a made-up mouse click, which would land on
      // whatever the window that just opened put under the finger.
      if (e.cancelable) e.preventDefault();
      setDragging(false);
      if (isClick) {
        onClick?.();
      } else {
        onMove(id, tempPos.x, tempPos.y);
      }
    }

    // The system took the touch over (a gesture, an incoming call): drop the icon where it was.
    function handleTouchCancel() {
      setDragging(false);
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: false });
    window.addEventListener("touchcancel", handleTouchCancel);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [dragging, offset.x, offset.y, tempPos.x, tempPos.y]);

  return (
    <div
      class="desktop-icon"
      style={{
        left: `${dragging ? tempPos.x : x}px`,
        top: `${dragging ? tempPos.y : y}px`,
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      <img src={img} alt="" draggable={false} />
      <span>{label}</span>
    </div>
  );
}
