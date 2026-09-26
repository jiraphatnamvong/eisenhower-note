import {
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
} from "@dnd-kit/core";

// Cards are small targets: prefer the pointer position, fall back to rect
// intersection so the big quadrant containers still catch drags.
// Keyboard drags have no pointer coordinates: a wide inbox card translated by
// top-left leaks into the neighbouring quadrant under rectIntersection, so
// resolve by the collision rect's corner against cards, then containers.
export const matrixCollisionDetection: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  if (within.length > 0) return within;

  if (!args.pointerCoordinates) {
    const { collisionRect, droppableContainers, droppableRects } = args;
    const corner = { x: collisionRect.left, y: collisionRect.top };
    const underCorner = (
      pred: (c: (typeof droppableContainers)[number]) => boolean,
    ) =>
      droppableContainers
        .filter(pred)
        .filter((c) => {
          const rect = droppableRects.get(c.id);
          return (
            rect &&
            corner.x >= rect.left &&
            corner.x <= rect.left + rect.width &&
            corner.y >= rect.top &&
            corner.y <= rect.top + rect.height
          );
        })
        .map((c) => ({ id: c.id, data: { value: 1 } }));

    const cards = underCorner((c) => Boolean(c.data.current?.task));
    if (cards.length > 0) return cards;

    const hit = underCorner(
      (c) => typeof c.data.current?.quadrant === "number",
    );
    if (hit.length > 0) return hit;
  }

  return rectIntersection(args);
};
