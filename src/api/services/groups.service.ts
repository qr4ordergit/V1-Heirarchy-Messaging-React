import { withTargetUser } from "../../utils/constant";
import { api } from "../axios";
import { ENDPOINTS } from "../endpoints";

interface GetParams{
limit : number;
cursor? : string | null
}

interface LeaveGroup { 
  group_id : string;
  operation : string;
}

export const GroupService = {
  getGroups: async (params : GetParams) => {
    const response = await api.get(withTargetUser(ENDPOINTS.GROUPS.LIST),{params : params.cursor === null ? {limit : params.limit}  :  {limit : params.limit , cursor : params.cursor}});
    return response.data;
  },
   leaveGroup: async (data: LeaveGroup) => {
      const response = await api.post(withTargetUser(ENDPOINTS.GROUPS.LEAVE),data);
      return response.data;
    },
};
