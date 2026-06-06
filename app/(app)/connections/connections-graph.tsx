"use client";

import Link from "next/link";
import type { KnowledgeGraph } from "@/lib/connections/graph";
import { createConnectionCollectionAction } from "@/lib/connections/actions";
import { Button } from "@/components/ui/button";

export function ConnectionsGraph({ graph }: { graph: KnowledgeGraph }) {
  const ids = graph.nodes.map((node) => node.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="relative h-80 rounded-md border bg-muted/20">
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {graph.edges.map((edge) => {
            const from = position(graph.nodes.findIndex((n) => n.id === edge.from.id), graph.nodes.length);
            const to = position(graph.nodes.findIndex((n) => n.id === edge.to.id), graph.nodes.length);
            return (
              <line
                key={`${edge.from.id}-${edge.to.id}`}
                x1={`${from.x}%`}
                y1={`${from.y}%`}
                x2={`${to.x}%`}
                y2={`${to.y}%`}
                stroke="currentColor"
                className="text-border"
                strokeWidth={Math.max(1, Math.round(edge.score * 3))}
              />
            );
          })}
        </svg>
        {graph.nodes.map((node, index) => {
          const pos = position(index, graph.nodes.length);
          return (
            <Link
              key={node.id}
              href={`/read/${node.id}`}
              className="absolute max-w-[9rem] -translate-x-1/2 -translate-y-1/2 rounded-md border bg-background px-2 py-1 text-center text-xs shadow-sm hover:border-ring"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            >
              <span className="line-clamp-2">{node.title}</span>
            </Link>
          );
        })}
      </div>

      {ids.length > 0 && (
        <form
          action={createConnectionCollectionAction.bind(
            null,
            "Connection cluster",
            ids,
          )}
        >
          <Button type="submit" size="sm" variant="secondary">
            Save cluster as collection
          </Button>
        </form>
      )}
    </div>
  );
}

function position(index: number, total: number) {
  if (total <= 1) return { x: 50, y: 50 };
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: 50 + Math.cos(angle) * 34,
    y: 50 + Math.sin(angle) * 36,
  };
}
