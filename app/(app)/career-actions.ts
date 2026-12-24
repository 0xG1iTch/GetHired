"use server";
import {revalidatePath} from "next/cache";
import {changeCareer} from "@/services/career-actions";
import {requireViewer} from "./viewer";

export async function recordChoice(_message:string,form:FormData){
  const viewer=await requireViewer();
  const jobId=form.get("jobId"),skill=form.get("skill");
  const change=jobId ? form.get("operation")==="remove" ? {action:"forget",jobId} :
    {action:"track",decision:{jobId,stage:form.get("stage"),followUp:form.get("followUp")||null}} :
    {action:"goal",goal:skill?{skill,targetDay:form.get("targetDay")||null}:null};
  try{await changeCareer(viewer,change)}
  catch{return "Unable to save. Check the details and try again."}
  revalidatePath("/applications");revalidatePath("/roadmap");revalidatePath("/agent"); revalidatePath("/opportunities","layout");
  return "Saved";
}
