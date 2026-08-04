import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHistory } from './history';
import { setAttribute } from './setAttribute';
import { setText } from './setText';
import { el, sampleDoc, text } from './testUtils';

describe('createHistory — coalescing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('colapsa una ráfaga de setText con el mismo coalesceKey dentro de la ventana', () => {
    const doc = sampleDoc([el('p', { children: [text('t0', '')] })]);
    const history = createHistory(doc);

    history.execute(setText('p', [text('t1', 'h')]));
    vi.advanceTimersByTime(100);
    history.execute(setText('p', [text('t2', 'ho')]));
    vi.advanceTimersByTime(100);
    history.execute(setText('p', [text('t3', 'hol')]));

    expect(history.undo()).toBe(true);
    expect(history.document).toEqual(doc);
    expect(history.canUndo).toBe(false);
  });

  it('no colapsa si pasó la ventana de 420ms', () => {
    const doc = sampleDoc([el('p', { children: [text('t0', '')] })]);
    const history = createHistory(doc);

    history.execute(setText('p', [text('t1', 'h')]));
    vi.advanceTimersByTime(500);
    history.execute(setText('p', [text('t2', 'ho')]));

    expect(history.undo()).toBe(true);
    expect(history.document).toEqual(sampleDoc([el('p', { children: [text('t1', 'h')] })]));
    expect(history.undo()).toBe(true);
    expect(history.document).toEqual(doc);
  });

  it('setAttribute no coalesce (no declara coalesceKey): cada llamada apila su propia entrada', () => {
    const doc = sampleDoc([el('p')]);
    const history = createHistory(doc);

    history.execute(setAttribute('p', 'class', 'a'));
    history.execute(setAttribute('p', 'class', 'b'));

    expect(history.undo()).toBe(true);
    expect(history.undo()).toBe(true);
    expect(history.document).toEqual(doc);
    expect(history.canUndo).toBe(false);
  });
});

describe('createHistory — undo/redo', () => {
  it('navega varios pasos hacia atrás y hacia adelante', () => {
    const doc = sampleDoc([el('a'), el('b')]);
    const history = createHistory(doc);

    history.execute(setAttribute('a', 'class', 'x'));
    history.execute(setAttribute('b', 'class', 'y'));
    const afterBoth = history.document;

    expect(history.undo()).toBe(true);
    expect(history.undo()).toBe(true);
    expect(history.document).toEqual(doc);
    expect(history.undo()).toBe(false);

    expect(history.redo()).toBe(true);
    expect(history.redo()).toBe(true);
    expect(history.canRedo).toBe(false);
    expect(history.document).toEqual(afterBoth);
  });

  it('execute vacía el redoStack', () => {
    const doc = sampleDoc([el('a')]);
    const history = createHistory(doc);

    history.execute(setAttribute('a', 'class', 'x'));
    history.undo();
    expect(history.canRedo).toBe(true);

    history.execute(setAttribute('a', 'class', 'z'));
    expect(history.canRedo).toBe(false);
  });

  it('llama onChange con el documento nuevo y los targetIds del comando', () => {
    const doc = sampleDoc([el('a')]);
    const onChange = vi.fn();
    const history = createHistory(doc, onChange);

    history.execute(setAttribute('a', 'class', 'x'));

    expect(onChange).toHaveBeenCalledWith(history.document, ['a']);
  });

  it('onChange en undo/redo usa los targetIds del comando invertido', () => {
    const doc = sampleDoc([el('a')]);
    const onChange = vi.fn();
    const history = createHistory(doc, onChange);

    history.execute(setAttribute('a', 'class', 'x'));
    onChange.mockClear();
    history.undo();

    expect(onChange).toHaveBeenCalledWith(doc, ['a']);
  });
});
