import { Button } from '@/components/ui/button';
import { SquaresFour, Table } from '@phosphor-icons/react';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

interface ViewSwitcherProps {
  view: 'cards' | 'table';
  onViewChange: (view: 'cards' | 'table') => void;
}

export function ViewSwitcher({ view, onViewChange }: ViewSwitcherProps) {
  const { t, isRTL } = useLanguage();

  return (
    <div className="flex gap-2">
      <Button
        variant={view === 'cards' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onViewChange('cards')}
        className={cn("gap-2", isRTL && "flex-row-reverse")}
      >
        <SquaresFour size={16} />
        {t('common.cards')}
      </Button>
      <Button
        variant={view === 'table' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onViewChange('table')}
        className={cn("gap-2", isRTL && "flex-row-reverse")}
      >
        <Table size={16} />
        {t('common.table')}
      </Button>
    </div>
  );
}
