import 'reflect-metadata';
import { Injectable } from '@nestjs/common';
import type { PreparedDocumentGraph } from '@collab/engine';

@Injectable()
export class PreparedGraphService {
  private graph: PreparedDocumentGraph | null = null;

  set(graph: PreparedDocumentGraph): void {
    this.graph = graph;
  }

  get(): PreparedDocumentGraph {
    if (!this.graph) {
      throw new Error('PreparedDocumentGraph not initialized. POST /admin/graph to set it.');
    }
    return this.graph;
  }

  clear(): void {
    this.graph = null;
  }

  isReady(): boolean {
    return this.graph !== null;
  }
}
