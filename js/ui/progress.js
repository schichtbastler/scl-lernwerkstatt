export function taskLabel(task) {
  return String((task && task.id) || '').replace('-', '.');
}

export function formatTaskTitle(task) {
  const num = taskLabel(task);
  const raw = String((task && task.level) || '').trim();
  const match = /^Aufgabe\s+\d+\s*\((.+)\)$/i.exec(raw);
  const suffix = match ? match[1].trim() : raw;
  return suffix ? `Aufgabe ${num} – ${suffix}` : `Aufgabe ${num}`;
}

export function findNextStep(lessons, lessonId, taskIndex) {
  const active = lessons.filter((l) => !l.locked);
  const lIdx = active.findIndex((l) => l.id === lessonId);
  if (lIdx < 0) return null;

  const lesson = active[lIdx];
  if (lesson.tasks && taskIndex + 1 < lesson.tasks.length) {
    const nextTask = lesson.tasks[taskIndex + 1];
    return {
      lessonId: lesson.id,
      taskIndex: taskIndex + 1,
      label: `Weiter zu Aufgabe ${taskLabel(nextTask)} →`
    };
  }

  const nextLesson = active[lIdx + 1];
  if (!nextLesson) return null;
  if (nextLesson.tasks && nextLesson.tasks.length > 0) {
    return {
      lessonId: nextLesson.id,
      taskIndex: 0,
      label: `Weiter zu Lektion ${nextLesson.id} (Aufgabe ${taskLabel(nextLesson.tasks[0])}) →`
    };
  }
  return {
    lessonId: nextLesson.id,
    taskIndex: 0,
    label: `Weiter zu Lektion ${nextLesson.id} (Praxis-Leitfaden) →`
  };
}

export function findResumeTarget(lessons, completed, lastLessonId) {
  const active = lessons.filter((l) => !l.locked);
  for (const l of active) {
    if (!l.tasks || l.tasks.length === 0) continue;
    for (let i = 0; i < l.tasks.length; i++) {
      const t = l.tasks[i];
      if (!completed || !completed[t.id]) {
        return {
          lessonId: l.id,
          taskIndex: i,
          label: `Weitermachen (Aufgabe ${taskLabel(t)})`
        };
      }
    }
  }
  const fallback = active.find((l) => l.id === lastLessonId) || active[0];
  return {
    lessonId: fallback ? fallback.id : 1,
    taskIndex: 0,
    label: `Weitermachen (Lektion ${fallback ? fallback.id : 1})`
  };
}