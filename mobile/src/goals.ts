import type { Goal } from './data';

// Older goals stored midnight as an ISO instant. New deadlines are local dates.
export function dueKey(goal: Goal): string {
  if (!goal.due) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(goal.due)) return goal.due;
  const d = new Date(goal.due);
  if (Number.isNaN(d.getTime())) return '';
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}

export const priorities = ['High', 'Medium', 'Low'] as const;
export function byGoal(a: Goal, b: Goal) {
  return Number(a.current >= a.target) - Number(b.current >= b.target)
    || priorities.indexOf(a.priority ?? 'Medium') - priorities.indexOf(b.priority ?? 'Medium')
    || (dueKey(a) || 'z').localeCompare(dueKey(b) || 'z');
}

export function dueLabel(goal: Goal, today: string) {
  if (goal.current >= goal.target) return 'Completed';
  const due = dueKey(goal);
  if (!due) return 'No deadline';
  if (due === today) return 'Due today';
  const date = new Date(due + 'T12:00:00');
  const label = date.toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: today.slice(0,4) === due.slice(0,4) ? undefined : 'numeric'
  });
  return (due < today ? 'Overdue · ' : 'Due ') + label;
}
