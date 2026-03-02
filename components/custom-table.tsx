import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
  PaginationContent,
} from "@/components/ui/pagination";

type Column = {
  header: string;
  accessorKey: string;
  cell?: (row: any, index: number) => React.ReactNode;
};

type CustomTableProps = {
  columns: Column[];
  data: any[];
  rowsPerPage?: number;
};

const CustomTable: React.FC<CustomTableProps> = ({
  columns,
  data,
  rowsPerPage = 5,
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(data.length / rowsPerPage);

  const startIndex = (currentPage - 1) * rowsPerPage;
  const currentData = data.slice(startIndex, startIndex + rowsPerPage);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
  };

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-slate-700/50">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/30">
              {columns.map((col) => (
                <TableHead
                  key={col.accessorKey}
                  className="capitalize text-slate-400 font-medium"
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentData.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-slate-500"
                >
                  No data found.
                </TableCell>
              </TableRow>
            ) : (
              currentData.map((row, rowIndex) => (
                <TableRow
                  key={rowIndex}
                  className="border-slate-700/50 hover:bg-slate-800/30 transition-colors"
                >
                  {columns.map((col) => {
                    const cellContent = col.cell
                      ? col.cell(row, startIndex + rowIndex)
                      : row[col.accessorKey];
                    return (
                      <TableCell
                        key={col.accessorKey}
                        className="text-slate-300"
                      >
                        {cellContent}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 mb-2">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="text-slate-400 hover:text-cyan-400 hover:bg-slate-800/50 border-slate-700/50"
                />
              </PaginationItem>

              {[...Array(totalPages)].map((_, index) => {
                const page = index + 1;
                if (
                  totalPages <= 7 ||
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
                ) {
                  return (
                    <PaginationItem key={page}>
                      <PaginationLink
                        href="#"
                        isActive={currentPage === page}
                        onClick={() => handlePageChange(page)}
                        className={
                          currentPage === page
                            ? "bg-cyan-600/20 border-cyan-500/50 text-cyan-400 hover:bg-cyan-600/30"
                            : "text-slate-400 hover:text-cyan-400 hover:bg-slate-800/50 border-slate-700/50"
                        }
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  );
                } else if (
                  (page === 2 && currentPage > 3) ||
                  (page === totalPages - 1 && currentPage < totalPages - 2)
                ) {
                  return (
                    <PaginationItem key={page}>
                      <PaginationEllipsis className="text-slate-500" />
                    </PaginationItem>
                  );
                }
                return null;
              })}

              <PaginationItem>
                <PaginationNext
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="text-slate-400 hover:text-cyan-400 hover:bg-slate-800/50 border-slate-700/50"
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
};

export default CustomTable;
