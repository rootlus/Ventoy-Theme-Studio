/**
 * history.js — Undo / Redo History Engine (Supports 120 states)
 */

import { cloneState } from './state.js';

export class HistoryManager {
  constructor(maxStates = 120) {
    this.maxStates = Math.max(100, maxStates);
    this.stack = [];
    this.index = -1;
    this._lastCoalesceKey = null;
    this._lastPushTime = 0;
  }

  init(initialState) {
    this.stack = [cloneState(initialState)];
    this.index = 0;
    this._lastCoalesceKey = null;
    this._lastPushTime = Date.now();
  }

  push(state, coalesceKey = null) {
    const now = Date.now();
    const snapshot = cloneState(state);

    // Coalesce rapid slider/drag mutations under the same key within 450ms
    if (
      coalesceKey &&
      coalesceKey === this._lastCoalesceKey &&
      now - this._lastPushTime < 450 &&
      this.index >= 0
    ) {
      this.stack[this.index] = snapshot;
      this._lastPushTime = now;
      return;
    }

    // Drop redo branch
    if (this.index < this.stack.length - 1) {
      this.stack = this.stack.slice(0, this.index + 1);
    }

    this.stack.push(snapshot);
    if (this.stack.length > this.maxStates) {
      this.stack.shift();
    }
    this.index = this.stack.length - 1;
    this._lastCoalesceKey = coalesceKey;
    this._lastPushTime = now;
  }

  canUndo() {
    return this.index > 0;
  }

  canRedo() {
    return this.index >= 0 && this.index < this.stack.length - 1;
  }

  undo() {
    if (!this.canUndo()) return null;
    this.index -= 1;
    this._lastCoalesceKey = null;
    return cloneState(this.stack[this.index]);
  }

  redo() {
    if (!this.canRedo()) return null;
    this.index += 1;
    this._lastCoalesceKey = null;
    return cloneState(this.stack[this.index]);
  }

  getInfo() {
    return {
      current: this.index + 1,
      total: this.stack.length,
      max: this.maxStates
    };
  }
}
