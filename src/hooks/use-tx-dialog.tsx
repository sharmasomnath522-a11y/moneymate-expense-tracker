import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { TransactionDialog } from "@/components/app/transaction-dialog";
import type { Transaction, TxType } from "@/lib/finance";

const Ctx = createContext<{ openNew: (type?: TxType) => void; openEdit: (t: Transaction) => void }>({
  openNew: () => {},
  openEdit: () => {},
});

export function TxDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [tx, setTx] = useState<Transaction | null>(null);
  const [type, setType] = useState<TxType>("expense");
  const openNew = useCallback((t: TxType = "expense") => {
    setTx(null);
    setType(t);
    setOpen(true);
  }, []);
  const openEdit = useCallback((t: Transaction) => {
    setTx(t);
    setOpen(true);
  }, []);
  return (
    <Ctx.Provider value={{ openNew, openEdit }}>
      {children}
      <TransactionDialog open={open} onOpenChange={setOpen} transaction={tx} defaultType={type} />
    </Ctx.Provider>
  );
}

export const useTxDialog = () => useContext(Ctx);
