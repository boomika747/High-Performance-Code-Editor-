import './style.css';

const editorInput = document.querySelector('[data-test-id="editor-input"]');
const eventLogList = document.querySelector('[data-test-id="event-log-list"]');

let undoStack = [];
let redoStack = [];
undoStack.push(editorInput.value);

window.getEditorState = () => {
  return {
    content: editorInput.value,
    historySize: undoStack.length
  };
};

let highlightCallCount = 0;
window.getHighlightCallCount = () => {
  return highlightCallCount;
};

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

const highlightSyntax = debounce(() => {
  highlightCallCount++;
}, 150);

function logEvent(text) {
  const entry = document.createElement('div');
  entry.setAttribute('data-test-id', 'event-log-entry');
  entry.className = 'log-entry';
  entry.textContent = text;
  eventLogList.appendChild(entry);
  eventLogList.scrollTop = eventLogList.scrollHeight;
}

function saveState() {
  const currentState = editorInput.value;
  if (undoStack[undoStack.length - 1] !== currentState) {
    undoStack.push(currentState);
    redoStack = []; 
  }
}

let chordKPressed = false;
let chordTimer = null;

editorInput.addEventListener('input', (e) => {
  logEvent(`input`);
  saveState();
  highlightSyntax();
});

['keyup', 'compositionstart', 'compositionupdate', 'compositionend'].forEach(eventType => {
  editorInput.addEventListener(eventType, (e) => {
    let msg = `${eventType}`;
    if (e.key) msg += `: key=${e.key}`;
    logEvent(msg);
  });
});

editorInput.addEventListener('keydown', (e) => {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const isModifier = isMac ? e.metaKey : e.ctrlKey;
  
  let msg = `keydown: key=${e.key} code=${e.code} modifier=${isModifier}`;
  logEvent(msg);

  // Undo / Redo
  if (isModifier && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) {
      if (redoStack.length > 0) {
        let state = redoStack.pop();
        if (undoStack[undoStack.length - 1] !== editorInput.value) {
            undoStack.push(editorInput.value);
        }
        undoStack.push(state);
        editorInput.value = state;
        logEvent('Action: Redo');
      }
    } else {
      if (undoStack.length > 1) { 
        let state = undoStack.pop();
        redoStack.push(state);
        editorInput.value = undoStack[undoStack.length - 1]; 
        logEvent('Action: Undo');
      }
    }
    return;
  }

  // Save
  if (isModifier && e.key.toLowerCase() === 's') {
    e.preventDefault();
    logEvent('Action: Save');
    return;
  }

  // Chord Ctrl+K, Ctrl+C
  if (isModifier && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    chordKPressed = true;
    if (chordTimer) clearTimeout(chordTimer);
    chordTimer = setTimeout(() => {
      chordKPressed = false;
    }, 2000);
    return;
  }

  if (isModifier && e.key.toLowerCase() === 'c' && chordKPressed) {
    e.preventDefault();
    logEvent('Action: Chord Success');
    chordKPressed = false;
    clearTimeout(chordTimer);
    return;
  } else if (chordKPressed) {
    if (!['control', 'meta', 'shift', 'alt'].includes(e.key.toLowerCase())) {
      chordKPressed = false;
      clearTimeout(chordTimer);
    }
  }

  // Comments (Ctrl+/)
  if (isModifier && e.key === '/') {
    e.preventDefault();
    const start = editorInput.selectionStart;
    const end = editorInput.selectionEnd;
    const val = editorInput.value;
    
    let startLinePos = val.lastIndexOf('\n', start - 1) + 1;
    let endLinePos = val.indexOf('\n', end);
    if (endLinePos === -1) endLinePos = val.length;

    let linesStr = val.substring(startLinePos, endLinePos);
    let lines = linesStr.split('\n');
    let allCommented = lines.every(line => line.trim() === '' || line.trim().startsWith('//'));

    if (allCommented && lines.some(line => line.trim() !== '')) {
      lines = lines.map(line => {
        if (line.trim() === '') return line;
        let commentIdx = line.indexOf('//');
        let afterComment = line.substring(commentIdx + 2);
        if (afterComment.startsWith(' ')) {
           return line.substring(0, commentIdx) + afterComment.substring(1);
        }
        return line.substring(0, commentIdx) + afterComment;
      });
    } else {
      lines = lines.map(line => '// ' + line);
    }

    let newLinesStr = lines.join('\n');
    editorInput.value = val.substring(0, startLinePos) + newLinesStr + val.substring(endLinePos);
    editorInput.selectionStart = startLinePos;
    editorInput.selectionEnd = startLinePos + newLinesStr.length;
    saveState();
    return;
  }

  // Tab
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = editorInput.selectionStart;
    const end = editorInput.selectionEnd;
    const val = editorInput.value;

    let startLinePos = val.lastIndexOf('\n', start - 1) + 1;
    let endLinePos = val.indexOf('\n', end);
    if (endLinePos === -1) endLinePos = val.length;

    let linesStr = val.substring(startLinePos, endLinePos);
    let lines = linesStr.split('\n');

    if (e.shiftKey) {
      let charsRemovedTotalStart = 0;
      let charsRemovedTotalEnd = 0;

      let outdentedLines = lines.map((line, index) => {
        let removed = 0;
        if (line.startsWith('  ')) {
          removed = 2;
        } else if (line.startsWith(' ')) {
          removed = 1;
        }
        if (index === 0) charsRemovedTotalStart = removed;
        charsRemovedTotalEnd += removed;
        return line.substring(removed);
      });

      let newLinesStr = outdentedLines.join('\n');
      editorInput.value = val.substring(0, startLinePos) + newLinesStr + val.substring(endLinePos);
      editorInput.selectionStart = Math.max(startLinePos, start - charsRemovedTotalStart);
      editorInput.selectionEnd = Math.max(startLinePos, end - charsRemovedTotalEnd);
    } else {
      let indentedLines = lines.map(line => '  ' + line);
      let newLinesStr = indentedLines.join('\n');
      
      editorInput.value = val.substring(0, startLinePos) + newLinesStr + val.substring(endLinePos);
      editorInput.selectionStart = start + 2;
      editorInput.selectionEnd = end + (lines.length * 2);
    }
    saveState();
    return;
  }

  // Enter
  if (e.key === 'Enter') {
    e.preventDefault();
    const start = editorInput.selectionStart;
    const end = editorInput.selectionEnd;
    const val = editorInput.value;
    
    let startLinePos = val.lastIndexOf('\n', start - 1) + 1;
    let currentLine = val.substring(startLinePos, start);
    
    let match = currentLine.match(/^(\s*)/);
    let indentation = match ? match[1] : '';

    editorInput.value = val.substring(0, start) + '\n' + indentation + val.substring(end);
    editorInput.selectionStart = editorInput.selectionEnd = start + 1 + indentation.length;
    saveState();
    return;
  }
});
