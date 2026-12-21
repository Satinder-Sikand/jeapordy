export interface BoardQuestionItem {
  id: string;
  value: number;
  used: boolean;
  /** Only provided in host variant — never passed by PlayPage */
  isDailyDouble?: boolean;
}

export interface BoardCategoryItem {
  id: string;
  name: string;
  questions: BoardQuestionItem[];
}

export interface BoardProps {
  categories: BoardCategoryItem[];
  variant: 'play' | 'host';
  onTileClick?: (questionId: string) => void;
}

export function Board({ categories, variant, onTileClick }: BoardProps) {
  const columnCount = Math.max(categories.length, 1);

  return (
    <div
      className="jeopardy-board"
      style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="Jeopardy board"
    >
      {categories.map((category) => (
        <div key={category.id} className="board-column" role="rowgroup">
          <div className="board-category" role="columnheader">
            {category.name || 'Untitled'}
          </div>
          {category.questions.map((question) => {
            const disabled = variant === 'play' ? question.used || !onTileClick : !onTileClick;
            const label =
              variant === 'host'
                ? `$${question.value}${question.used ? ' (used)' : ''}`
                : question.used
                  ? ''
                  : `$${question.value}`;

            return (
              <button
                key={question.id}
                type="button"
                disabled={disabled}
                onClick={() => onTileClick?.(question.id)}
                className={`board-tile ${variant === 'host' ? 'host-variant' : ''} ${
                  question.used ? 'used' : ''
                }`}
                aria-label={`${category.name} for $${question.value}${question.used ? ', used' : ''}`}
              >
                {label}
                {variant === 'host' && question.isDailyDouble && !question.used && (
                  <span className="dd-dot">DD</span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
