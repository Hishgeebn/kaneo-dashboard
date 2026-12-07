/** Rows on one screen of the «Албад» / «Системүүд» and «Хүмүүс» cards; more rows rotate in pages. */
export const ROWS_PER_PAGE = 10;
/** Height of one «Албад» / «Хүмүүс» row: an equal share of the card, so 10 rows fill it (≈4em at 16:9; a link, well over 44 px). */
export const ROW_HEIGHT = `${100 / ROWS_PER_PAGE}%`;
/** Rows on one screen of a single person's task list (section heads count as rows; they are shorter). */
export const PERSON_ROWS_PER_PAGE = 10;
/** Height of one row of a person's task list: under the filter row, 10 rows leave room at the bottom for the page marks. */
export const PERSON_ROW_HEIGHT = "3.6em";
