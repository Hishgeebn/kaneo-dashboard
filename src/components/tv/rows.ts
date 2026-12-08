/** Rows on one screen of the «Албад» and «Хүмүүс» cards; more rows rotate in pages. 5 since «Системүүд» took the bottom strip. */
export const ROWS_PER_PAGE = 5;
/** Height of one «Албад» / «Хүмүүс» row: an equal share of the card, so 5 rows fill it (≈4em at 16:9 with 3 rows of systems below; a link, well over 44 px). */
export const ROW_HEIGHT = `${100 / ROWS_PER_PAGE}%`;
/** Height of one task row on the TV (TaskRow: a 2-line title over who · алба · chips); the list scrolls (AutoScroll). */
export const PERSON_ROW_HEIGHT = "6.6em"; // room for the 44 px «2/5 дэд ажил» button under a 2-line title
