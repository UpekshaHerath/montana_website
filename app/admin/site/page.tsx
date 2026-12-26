import { ActionForm, PhotoField } from "@/components/admin/forms";
import AdminPage from "@/components/admin/AdminPage";
import { adminSite, photoUrl } from "@/lib/supabase";
import { saveSettings } from "../actions";

async function SiteDetailsContent() {
  const { settings: s } = await adminSite();
  return (
    <>
      <div className="title"><h1>Site details</h1></div>
      <ActionForm action={saveSettings} submit="Save details">
        <h2>About us</h2>
        <label>Heading<input name="about_heading" defaultValue={s.about_heading} maxLength={60} required /></label>
        <label>About the institute<textarea name="about_body" defaultValue={s.about_body} maxLength={420} rows={4} /></label>
        <label>Vision<textarea name="vision" defaultValue={s.vision} maxLength={200} rows={2} /></label>
        <label>Mission<textarea name="mission" defaultValue={s.mission} maxLength={200} rows={2} /></label>
        <h2>Director</h2>
        <PhotoField key={s.director_photo} current={s.director_photo && photoUrl(s.director_photo)} />
        <label>Name<input name="director_name" defaultValue={s.director_name} maxLength={80} /></label>
        <label>Role<input name="director_role" defaultValue={s.director_role} maxLength={80} /></label>
        <label>Message<textarea name="director_message" defaultValue={s.director_message} maxLength={420} rows={4} /></label>
        <h2>Contact</h2>
        <p>Leave a box empty to hide it on the site.</p>
        <label>Phone<input name="phone" type="tel" defaultValue={s.phone} maxLength={30} /></label>
        <label>WhatsApp number<input name="whatsapp" type="tel" defaultValue={s.whatsapp} maxLength={30} /></label>
        <label>Email<input name="email" type="email" defaultValue={s.email} maxLength={120} /></label>
        <label>Address<input name="address" defaultValue={s.address} maxLength={160} /></label>
      </ActionForm>
    </>
  );
}

export default function SiteDetails() {
  return <AdminPage at="/admin/site"><SiteDetailsContent /></AdminPage>;
}
