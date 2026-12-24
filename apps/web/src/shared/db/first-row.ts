/** The row that an insert or an update of an existing record returned. */
export function firstRow<Row>(rows: Row[]): Row {
  const [row] = rows;
  if (row === undefined) throw new Error("The database returned no row");
  return row;
}
