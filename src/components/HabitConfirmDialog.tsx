import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Flame } from "lucide-react";

interface Props {
  open: boolean;
  habitName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const HabitConfirmDialog = ({ open, habitName, onConfirm, onCancel }: Props) => {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="max-w-[340px] rounded-2xl bg-card border-border">
        <DialogHeader className="items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center mx-auto glow-primary">
            <Flame size={28} className="text-primary" />
          </div>
          <DialogTitle className="text-lg">Ready to commit?</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            <strong className="text-foreground">{habitName}</strong> will become part of your daily routine.
            Stay consistent and earn XP every day. 🔥
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row gap-3 mt-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium transition-all hover:opacity-90"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium glow-primary transition-all hover:opacity-90"
          >
            Yes, Let's Go!
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HabitConfirmDialog;
