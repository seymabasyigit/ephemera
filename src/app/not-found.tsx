import { Go, Status } from "@/components/shell/app";
export default function NotFound() {
  return <Status title="Nothing at this address."><Go route={{ to: "create" }} className="btn"><span>Make a ticket</span></Go></Status>;
}
