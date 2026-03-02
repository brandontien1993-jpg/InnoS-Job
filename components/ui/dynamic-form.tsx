import { Trash } from "lucide-react"
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button"

interface DynamicFormItemProps {
  fields: string[];
  item: any;
  index: number;
  itemType: string;
  handleItemChange: (itemType: string, index: number, field: string, value: string) => void;
  handleRemoveItem: (itemType: string, index: number) => void;
}

const DynamicFormItem: React.FC<DynamicFormItemProps> = ({
  fields,
  item,
  index,
  itemType,
  handleItemChange,
  handleRemoveItem,
}) => {
  return (
    <div className="grid grid-cols-12 gap-2">
      {fields.map((field, idx) => (
        <div key={idx} className="col-span-6">
          <Input
            value={item[field]}
            onChange={(e) => handleItemChange(itemType, index, field, e.target.value)}
            placeholder={field.replace(/([A-Z])/g, ' $1').trim()}
          />
        </div>
      ))}

      <div className="col-span-12 text-right">
        <Button variant="destructive" size="sm" onClick={() => handleRemoveItem(itemType, index)}>
          <Trash />
        </Button>
      </div>
    </div>
  );
};

export default DynamicFormItem;