import { Menu } from "@mantine/core";
import useContactNameProvider from "../../../hooks/useContactNameProvider";

interface SEEN_BY_DROPDOWN_LIST {
  seenBy: string[];
}

function SeenByDropdown({ seenBy }: SEEN_BY_DROPDOWN_LIST) {
  const contactNameProvider = useContactNameProvider();
  return (
    <Menu shadow="md" position="left" trigger="hover">
      <Menu.Target>
        <div className="relative bg-transparent h-4 w-4 border border-white rounded-full text-white cursor-pointer">
          <div className="text-[8px] font-bold absolute top-1/2 left-1/2 -translate-1/2">
            {seenBy.length}
          </div>
        </div>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Seen by</Menu.Label>
        {seenBy.map((user) => (
          <Menu.Item className="font-xs" key={user}>
            <div className="text-xs">{contactNameProvider(user)}</div>
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}

export default SeenByDropdown;
