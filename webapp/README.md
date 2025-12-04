# ui5-jtc-invoice

# Configuration
## Setup git account for VSCode
1. Install GIT Bash
2. Clone git project
3. execute cmd `git config --global user.name "account_name"`
4. execute cmd `git config --global user.email "usermail@mail.com"`
## Preparation
1. execute cmd `npm install`
2. update username / password in `.env` file
3. update conn_user, conn_password and abap_transport in `.nwabaprc` file
4. execute cmd `git update-index --assume-unchanged .env` to untrack `.env` file
5. execute cmd `git update-index --assume-unchanged .nwabaprc` to untract `.nwabaprc` file
## Running dev local:
1. run `npm start` when running dev local with global theme
2. run `npm run startdev` when running dev local without global theme
## Deploy code
1. update TR number in `.nwabaprc` file
2. run `npm run build`
3. run `npm run deploy` 

# History changes
> e-Invoice Fiori App<br> Hi All, please follow version managment from Git history

|Date       |Changed by    |Ticket                |Issue Description   |Object Files    |
|:--------:|:-------------:|----------------------|--------------------|---------------|
|08.02.2021|*Swami*        |```Issue 107```       |Landing page 3 months in all Apps using common funciton.|Master.controller.js|
|17.02.2021|*Swami*        |```CR-274```          |Expense type/sub exp type 'NA' will be populated if no data from AOR / PO / NA|Process.controller.js|
|26.02.2021|*Swami*        |```CR-312```          |Contract warning alert fix when first submit e-Invoice by Swami on 26.02.2021|Appstore.js|
|18.03.2021|*Bandana*      |```MOD006```          |Added navigation to create page.|Master.controller.js|
|18.03.2021|*Bandana*      |```MOD006```          |Added all relavant logics for create page|Create.controller.js| 
|18.03.2021|*Bandana*      |```MOD006```          |Added screen design for create page|Create.view.xml|
|18.03.2021|*Bandana*      |```MOD006```          |- Added logics to show and hide footer button for payment request creation screen<br>- Added logics to load searchhelp list for Vendor, Copy payment request, AOR linked to Utility number<br>- Clone payment request, Invoice types based on roles from backend,valid purchasing groups, currency, credit terms<br>- Added logic to load authorized roles on "LOAD" action.<br>- Added logic in updateApproversList function to send default purchasing group and setting busy indicator when loading response<br>- Added preGstAmt: aor.preGstAmt in aAorWatchList function<br>- Added Summation logic for pre gst for AOR & NA when multiples lines are added in link AOR & link NA procuremnet section<br>- Added logic to clear Pre GST, GST and Post GST when all lines for link AOR is removed|Appstore.js|
|18.03.2021|*Bandana*      |```MOD006```          |Added style for "More info" icon placement|style.css|
|18.03.2021|*Bandana*      |```MOD006```          |Added logic to show errors while re-routing|RerouteDialog.js|
|18.03.2021|*Bandana*      |```MOD006```          |Added logic to destroy Training Information dialog fragment|TrainingInformation.js|
|18.03.2021|*Bandana*      |```MOD006```          |"Downloaded on" restricting not to display for payment request|MoreInfoDialog.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |- Added footer information to display Pre GST, GST and Post GST amount for Payment instruction (PI)<br>- Changed Taxcode id to display as taxcode description in display mode|POWOSelection.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |Added footer information to display Pre GST, GST and Post GST amount for Payment instruction (PI)|AORSelection.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |Added condition to display radiobutton text in procurement section as "Others" for invoice and "NA" for payment Request|Process.view.xml|
|18.03.2021|*Bandana*      |```MOD006```          |4 Json models VendorVH, PaymentRequestVH, InvTypeVH, Temp added|manifest.json|
|18.03.2021|*Bandana*      |```MOD006```          |Added new Fragment for Copy Dialog Popout of Payment Request|dialogCopyPaymentRequest.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |Added new Fragment for More info Dialog for Payment Request|MoreInfoDialogPAYR.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |Added new Fragment to get value help for copying Payment Request|ValueHelpPaymentRequest.fragment.xml|
|18.03.2021|*Bandana*      |```MOD006```          |Added new Fragment to get value help for Vendor|ValueHelpVendor.fragment.xml|
|28.03.2021|*Bandana*      |```MOD006```          |Added all relavant logics for create page|Create.controller.js|
|28.03.2021|*Bandana*      |```MOD006```          |Added screen design for create page|Create.view.xml|
|28.03.2021|*Bandana*      |```MOD006```          |Added logic to show status in proper order in drop down|Master.view.xml|
|28.03.2021|*Bandana*      |```MOD006```          |Removed ids in this fragment to avoid id dupliacte issue|RerouteDialog.fragment.xml|
|28.03.2021|*Bandana*      |```MOD006```          |- Added logics to show and hide footer button for payment request creation screen<br>- Added logics to show UTY linked AOR and NA<br>- Added logic to fetch status from backend in correct order instead of domain|Appstore.js|
|30.03.2021|*Bandana*      |```MOD006```          |Added logic to manipulate pre gst , gst and post for invoice type PI|Process.controller.js|
|30.03.2021|*Bandana*      |```MOD006```          |Removed ids from fragment to avoid duplicate id issues<br>- Value Help AOR, Value Asset , value Asset2, Costcentre, cost centre2, Fundcategory, GL, GL2,requestor|ValueHelp|
|31.03.2021|*Swami*        |```MOD011```          |Covering Officer Alert|<br>- CoveringOfficerSearch.js<br>- CoveringOfficerSearch.fragment<br>- Process.Controller.js<br>- AppStore.js|
|04.04.2021|*Bandana*      |```MOD006```          |Added Print related logic similar to BCI, vendor search refresh|Create.controller.js|
|04.04.2021|*Bandana*      |```MOD006```          |Procurement and Approval det should be hidden for FVO for payment request in draft|Process.view.xml|
|04.04.2021|*Bandana*      |```MOD006```          |Restricted busy indicator for GetAAlist for just PI|Appstore.js|
|04.04.2021|*Bandana*      |```MOD006```          |Restricted Credit Terms , added type and payment due date|MoreInfoDialog.fragment.xml|
|06.04.2021|*Bandana*      |```MOD006```          |Max length Desc to show in Description Field|Create.view.xml|
|06.04.2021|*Bandana*      |```MOD006```          |Allignment of Pre GST and GST amount|- AORSelection.fragment.xml<br>- NASelection.fragment.xml|
|06.04.2021|*Bandana*      |```MOD006```          |Restricted credit term for PI and Credit Note|Appstore.js|
|06.04.2021|*Bandana*      |```MOD006```          |Restricted Credit Terms  payment due date|MoreInfoDialog.fragment.xml|
|07.04.2021|*Swami*        |```TRGINFO```         |TRGINFO-Upload file validation|- TrainingInformation.js<br>- TrainingInformation.fragment<br>- AppStrore|
|11.04.2021|*Bandana*      |```MOD006```          |Added External Agency Number|- AORSelection.fragment.xml<br>- NASelection.fragment.xml <br>- POWOSelection.fragment.xml|
|11.04.2021|*Bandana*      |```MOD006```          |Company Code Validations - JTC9|- Process.view.xml<br>- Create.view.xml    <br>- Appstore.js<br>- TrainingInformation.fragment<br>- Create.controller.js<br>- Process.controller.js|
|19.04.2021|*Swami*        |```TRGINFO```         |TRGINFO button enable for POWO and AOR
AppStrore<br>- Process.view.xml<br>- process.controller|
|27.04.2021|*Swami*        |```ITS-46969```       |TRGINFO Select all and delete all|TraningInformation.js<br>- TraningInformation.fragment<br>- TraningSearch.js<br>- AppsStore.js|
|27.04.2021|*Bandana*      |```MOD006```          |Novation and Contract Expiry|AppsStore.js|
|29.04.2021|*Bandana*      |```MOD006```          |Taxcode Alligment|AORSelection.fragment.xml|
|29.04.2021|*Bandana*      |```MOD006```          |Novation Refreshing issue $ attachemnt delete issue|Create.controller.js|
|04.05.2021|*Bandana*      |```MOD006```          |Alligment|NASelection.fragment.xml|
|06.05.2021|*Bandana*      |```MOD006```          |Addition of Finance Information Section for UTY Pg for FVO|Create.view.xml|
|10.05.2021|*Bandana*      |```MOD006```          |SAVE button for UTY|Create.view.xml|
|10.05.2021|*Bandana*      |```MOD006```          |Upload Excel Issue|AppsStore.js|
|12.05.2021|*Bandana*      |```MOD006```          |Incorrect Taxcode Issue, AOR Excel upload issue, NA excel upload issue|Create.controller.js <br>- Process.controller.js|
|12.05.2021|*Bandana*      |```MOD006```          |Upload Excel Issue, Real Estate not updating issue|AppsStore.js|
|24.05.2021|*Bandana*      |```MOD006```          |Vendor Issue|Create.controller.js|
|26.05.2021|*Swami*        |```ITS-48390```       |Wrapping of system message title ui v1.67.0|- Create.view.xml<br>- Process.view.xml<br>- AppsStore.js|
|27.05.2021|*Bandana*      |```MOD006```          |Change of screen from Create to process for rerouted Inv and Cn PAYR|Process.controller.js<br>- Master.controller.js|
|31.05.2021|*Swami*        |```ITS-48390```       |Reverted Wrapping of system message title ui v1.67.0|Create.view.xml<br>- Process.view.xml<br>- AppsStore.js|
|31.05.2021|*Bandana*      |```MOD006```          |- Credit Note & Invoice Amount Validations while entering data<br>- Removed unwanted codes|Create.controller.js|
|31.05.2021|*Bandana*      |```MOD006```          |Duplicate id issue - destroyed dialogues|TraningInformation.js<br>- TraningSearch.js|  
|01.06.2021|*Bandana*      |```MOD006```          |Request for Cancellation Attachment Issue|Create.controller.js<br>- Process.controller.js|
|03.06.2021|*Bandana*      |```MOD006```          |Delete Button enable issue|AppStore.js|
|03.06.2021|*Bandana*      |```MOD006```          |Comparison of POWO date and Inv date|Create.controller.js|
|03.06.2021|*Bandana*      |```MOD006```          |Assigned inv date as current date for PI|Process.controller.js|
|05.06.2021|*Swami*        |```ITS-49049```       |fix 3 issues related to system message by *Swami* - 05.06.2021|Process.controller.js<br>- AppsStore.js|
|05.06.2021|*Swami*        |```ITS-47901```       |Auto tick GRSE to fix park issue by *Swami* 06.06.2021|Process.controller.js<br>- AppsStore.js|
|07.06.2021|*Bandana*      |```MOD006```          |Auto tick GRSE to fix park issue|Create.controller.js|
|10.06.2021|*Bandana*      |```MOD006```          |Addition of filter to Payment Request Value help & ReRoute remarks autopopulate for FVO during INV and CN|Create.controller.js|
|10.06.2021|*Bandana*      |```MOD006```          |Addition of filter to Payment Request Value help|ValueHelpPaymentRequest.fragment.xml|
|15.06.2021|*Bandana*      |```MOD006```          |Copy Payment Request Functionality change|AppStore.js|
|15.06.2021|*Bandana*      |```MOD006```          |Removed commented codes that belongs to MOD006 & added logic during reroute dialog|Process.controller.js|
|15.06.2021|*Bandana*      |```MOD006```          |Added comments|RerouteDialog.js|
|15.06.2021|*Bandana*      |```MOD006```          |Removed commented codes|Process.view.xml|
|16.06.2021|*Swami*        |```ITS-49703```       |Create On date is updated instead of download date|AppsStore.js|
|16.06.2021|*Bandana*      |```MOD006```          |Existing PO Message|Create.controller.js|
|18.06.2021|*Bandana*      |```MOD006```          |tool tip for exchange rate|Create.View.xml|
|24.06.2021|*Bandana*      |```MOD006```          |Workflow Log Label|Create.View.xml<br>- Process.View.xml|                    
|01.07.2021|*Bandana*      |```MOD006```          |- Exchange Rate Tool Tip Change<br>- Changing Amount ($)  GST ($)  Amount (After GST $)|- Create.View.xml|
|01.07.2021|*Bandana*      |```MOD006```          |Changing Amount ($)  GST ($)  Amount (After GST $)|POWOSelection.fragment.xml<br>- AORSelection.fragment.xml<br>- NASelection.fragment.xml|
|01.07.2021|*Bandana*      |```MOD006```          |Exchange Rate Tool Tip Change|Process.View.xml|
|02.07.2021|*Bandana*      |```MOD006```          |Changing Amount ($) from Amount|POWOSelection.fragment.xml| 
|07.07.2021|*Bandana*      |```MOD006```          |removed handle change cc from load|Process.controller.js|
|07.07.2021|*Bandana*      |```MOD006```          |removed add credit note button and invoice no button|create .View.xml|
|28.07.2021|*Swami*        |```MOD023```          |ITS-51187:AA DropDown List for Credit Note tagged|controller.Process|
|30.07.2021|*Bandana*      |```MOD006```          |Help File|Master.Controller.js| 
|05.08.2021|*Bandana*      |```ITS-```            |Edge Issues fix|Style.css|
|14.09.2021|*Swami*        |```ITS-51187```       |PROMPT: ITS-51187:AA DropDown List for Credit Note tagged|Process.controller<br>- InvMaintainService.js|
|22.09.2021|*Swami*        |```ITS--54968```      |PROMPT: ITS-54968:FIN grp can process draft UTY and non-UTY invoices|AppsStore.js|
|29.09.2021|*Bandana*      |```MOD026A```         |ITS-55110 : Error during park invoice of foreign Currency|AppsStore.js|
|09.10.2021|*Swami*        |                      |PROMPT:ITS-51187 :AA DropDown List for Credit Note tagged-Exchage rate input validate|- Process & Create.controller<br>- Process.view|
|14.10.2021|*Swami*        |                      |PROMPT: ITS-51187:AA DropDown List for Credit Note tagged-Exchage rate input validate<br>- Validation applied upon submission|Process.controller|
|15.10.2021|*Bandana*      |                      |PROMPT: Invoice Date Issue|Create.controller|
|22.10.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-Invoice App|Create.controller|
|27.10.2021|*Swami*        |```ITS-51496```       |PROMPT: ITS-51496 forceSelection="false" set|Create.View|
|30.10.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-Submit pragment for WF|submit.Fragment|
|22.11.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-visible AGD PO on mpre info|moreinfo.Fragment|
|22.11.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-visible instofin Visible|moreinfo.Fragment<br>- Create.contr<br>- AppStore|
|23.11.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-WF popover submit no bold and remark|PopoverSubmit.Fragment|
|24.11.2021|*Swami*        |```CR323```           |PROMPT:CR323-Faster Payment-ITS-56303-WF uty post|PopoverSubmit.Fragment<br>- help.service|
|29.11.2021|*Swami*        |```CR323```           |CR323-Faster Payment-ITS-56303-InsToFin for FVO , RO aft submit|Create & process.view<br>- AppStore.js|
|02.12.2021|*Swami*        |```CR323```           |CR323-Faster Payment-ITS-56303-IAO Post and FVO reverse|Master.contrlller<br>- help.json<br>- AppStore.js|
|02.12.2021|*Swami*        |                      |PROMPT:ITS-58464 - Email button email for BCI completed status|AppStore.js|
|05.12.2021|*Swami*        |                      |PROMPT:ITS-58464 - IAO can edit approved Invoices- AppStore.js<br>- Process.view|
|11.01.2022|*Swami*        |                      |PROMPT:ITS-51894 and 61146 - Disable POWO radio button for e-CN|AppStore.js|
|11.01.2022|*Swami*        |                      |BCI req for cancel button|- Create & Process.view<br>- help.json|
|11.01.2022|*Swami*        |                      |PROMPT:ITS-51894 - fix blank post message|Process.view|
|04.02.2022|*Swami*        |                      |PROMPT:ITS-62536 - enabled cancel for coverofficer popup |Process.view|
|22.03.2022|*Swami*        |                      |[FIORI]PROMPT:ITS-64247-Inv apps Inst to fin wid increase|- Process.view<br>- Create.view|
|09.04.2022|*Swami*        |                      |[FIORI]PROMPT:ITS-65805-Inv Auto untick fix|AppStore. js |
|23.05.2022|*Amye*         |```ITS-36762```       |Unable to view Tender/Quotation/Contract in Related Documents function in PROMPT 2.0|RelatedDocumentsDialog.js <br> RelatedDocumentsDialog.fragment.xml|
|08.11.2022|*Swami*        |```ITS-74500```       |ITS-74500:CR-333 GST dropdown validate|Create/Process/Master.controller.js<br>AppStore.js <br>|
|11.12.2022|*Swami*        |```ITS-74500```       |ITS-74500:CR-333 Post GST validate	 |Processcontroller.js,Process.view, AOR/NA Section view|AppStore.js <br>|
|09.01.2023|*Swami*        |```ITS-74500```       |ITS-74500:CR-333 Post GST validate-warning message based on inv doc year|AppStore.js <br>|
|01.02.2023|*Swami*        |```ITS-80133```       |ITS-80133:CR-333 Customer tax code pupup|AppStore.js <br>|
|08.05.2023|*Amye*         |```CR-337```          |CR-337 AGD Interface enhancement for new field InvoiceNow Indicator|1. Process.view.xml<br>2. MoreInfoDialog.fragment.xml|
|13.08.2023|*Swami*        |```SAP-17109```       |Only show eligible covering officer Indicator|1.Process.controller.js<br>2. |CoveringOfficerSearch.js|
|29.01.2024|*Swami*        |```ITS-100213```      |Payee Rounding error fix|1.Payee.js<br>
|19.02.2024|*Bong*         |```ITS-99014```       |SAP UI Enhancement|1. style.css|
|21.07.2024|*Swami*        |```ITS-111053```      |SAP UI Select to Combobox|
|27.09.2024|*Swami*        |```ITS-113944```      |PG group validate on reroute|1. Create.controller.js,RerouteDialog.js,RerouteDialog.fragment.xls and AppStore.js|
|29.10.2024|*Swami*        |```ITS-113536```      |Show designation on INV workflow|PopoverSubmit.fragment|
|12.11.2024|*Swami*        |```ITS-115889```      |ITS-115889 Unable to reroute WF fix|1.appsstore.js,2.reroutedialog.fragment|
|18.11.2024|*Swami*        |```ITS-117693```      |ITS-117693 Vendor name display issue for PAYR|
|09.01.2025|*Swami*        |```CR-340```          |CR-340 - button enable for finance users only|1.appsstore.js
|06.04.2025|*Swami*        |```ITS-124627```      |PR:ITS-124627:Submit WF issue-busy indicator with custom text|1.Process.controller.js,BusiDialog window added
|26.05.2025|*Swami*        |```ITS-123045```      |Submit WF issue-busy indicator with custom text change    |1.BusyDialog.fragment.xml
|02.06.2025|*Swami*        |```ITS-132044```      |PR:ITS-132044:Attachment file with hidden char|1.BaseController.js
|04.12.2025|*Swami*        |```ITS-132044```      |PR:ITS-123:new fixes done
|DD.MM.YYYY|*<Dev_Name>*   |```<Ticket_No>```     |<Ticket_Description>|<List of object files of change - seperated by tag br|