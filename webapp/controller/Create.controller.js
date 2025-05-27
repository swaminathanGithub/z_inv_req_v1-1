/* global _:true */
/* global mobx */
/* global mobxUtils */

sap.ui.define([
    "sg/gov/jtc/JTC-InvoiceApp/controller/BaseController",
    "sap/ui/core/UIComponent",
    "sap/ui/core/Fragment",
    "sap/ui/core/syncStyleClass",  // PR:ITS-124627:Submit WF issue-busy indicator
    "sap/ui/core/routing/History",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/ui/unified/FileUploader",
    "sg/gov/jtc/JTC-InvoiceApp/model/formatter",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvCommonService",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvApprovalService",
    "sg/gov/jtc/JTC-InvoiceApp/controller/RealEstate",
    "sg/gov/jtc/JTC-InvoiceApp/controller/CreditNoteVH",
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobxModel/MobxModel",
    "sap/ui/core/message/Message",
    "sap/ui/core/MessageType",
    "sap/ui/model/json/JSONModel",
    "./ShareController",
    "sap/ui/core/Core",
    "sap/ui/layout/HorizontalLayout",
    "sap/ui/layout/VerticalLayout",
    "sap/m/Dialog",
    "sap/m/DialogType",
    "sap/m/Button",
    "sap/m/ButtonType",
    "sap/m/Label",
    "sap/m/Text",
    "sap/m/TextArea",
    "sap/ui/model/FilterType"
], function (BaseController, UIComponent, Fragment, syncStyleClass, History, MessageToast, MessageBox,
    Filter, FilterOperator, Spreadsheet, FileUploader, formatter, InvMaintainService,
    InvCommonService, InvApprovalService, RealEstate, CreditNoteVH, MobxModel, Message,
    MessageType, JSONModel, ShareController,
    Core,
    HorizontalLayout,
    VerticalLayout,
    Dialog,
    DialogType,
    Button,
    ButtonType,
    Label,
    Text,
    TextArea,
    FilterType) {
    "use strict";
    return BaseController.extend("sg.gov.jtc.JTC-InvoiceApp.controller.Create", {
        formatter: formatter,
        onInit: function () {

            const appState = this.getOwnerComponent().getModel().getData();
            appState.callbackGetUpdatedAttachmentList = this.getUpdatedAttachmentList.bind(this);
            this.appState = appState;

            //TODO: remove these 2 lines later
            globalThis.app = appState;
            globalThis.appModel = this.getOwnerComponent().getModel();
            globalThis.processController = this;

            this.contentDensityClass = this.getOwnerComponent().getContentDensityClass();
            mobx.set(appState.view, "contentDensityClass", this.contentDensityClass);

            this.getView().addStyleClass(this.contentDensityClass);
            // set message model
            const oMessageManager = sap.ui.getCore().getMessageManager();
            this.getView().setModel(oMessageManager.getMessageModel(), "message");

            // activate automatic message generation for complete view
            oMessageManager.registerMessageProcessor(this.getOwnerComponent().getModel("inv"));
            this.oMessageManager = oMessageManager;

            // or just do it for the whole view
            oMessageManager.registerObject(this.getView(), true);

            this.oRouter = UIComponent.getRouterFor(this);
            this.procurementInfoPanel = this.byId("linkingPanel");

            // Inv Maintain Service
            this.invMaintainService = new InvMaintainService();

            // Inv Common service:
            this.invCommonModel = this.getOwnerComponent().getModel("invCommon");
            this.invCommonService = new InvCommonService();

            // Inv Approval service
            this._oInvApprovalModel = this.getOwnerComponent().getModel("invApproval");
            this._invApprovalService = new InvApprovalService();

            // Helper model
            this._oHelpModel = this.getOwnerComponent().getModel("help");

            // Local Model
            this._oLocalModel = new JSONModel();
            // this.getView().setModel(this._oLocalModel, "local");

            // View Model
            this._viewModel = new JSONModel({
                mode: "display",
                editMode: false,
                editButton: false,
                displayMode: true,
                naTableMode: "None",
                cnTableMode: "None",
                cnSectionVisible: false,
                lnkInvSectionVisible: false,
                createViewBusy: false,
                wfHistoryBusy: false,
                procurementDetailsBusy: false,
                //cnButtonVisible: false,
                financeInfoVisible: false,
                BCIVisible: false
            }, false);

            this._oView = this.getView();
            this.getView().setModel(this._oLocalModel, "oMessage");

            var oViewModel1 = new JSONModel({
                busy: true,
                delay: 0,
                ovvIndex: null,
                clonePoNum: null,
                showDtl: true,
                contractNo: "",
                showContractNo: false,
                serviceType: "9",
                poType: null,
                editable: true,
                isNew: true,
                minWidth: "Tablet",
                VO: [],
                AA: [],
                uploadAtt: [],
                bSave: true,
                bSubmit: true,
                bDelete: false,
                bWithdraw: false
            });

            this.setModel(oViewModel1, "objectView");

            this._shareController = new ShareController(this._oView);

            this.oRouter = UIComponent.getRouterFor(this);
            this.oRouter.getRoute("Create").attachPatternMatched(this.onObjectMatched, this); //callback function, will be called when re-run

            // this.oRouter.getRoute("display").attachPatternMatched(this.onObjectMatched, this);
            sap.ui.getCore().fileUploadArr = [];
            this.attachmentSyncer();

            //Start swami 28/05 busy indication
            sap.ui.core.BusyIndicator.hide();
            //End swami 28/05 busy indication   
        },
        onObjectMatched: function (oEvent) {

            this.appState.view.createViewBusy = true;
            this.oMessageManager.removeAllMessages();
            const appState = this.getOwnerComponent().getModel().getData();
            appState.callbackGetUpdatedAttachmentList = this.getUpdatedAttachmentList.bind(this);
            this.getUpdatedAttachmentList();
            this._oInvModel = this.getView().getModel("inv");
            this._oInvModel.attachRequestFailed(() => {
                this.appState.view.createViewBusy = false;
            });

            this.appState.initializeDocument();
            this._argPath = oEvent.getParameter("arguments").path;
            if (this._argPath === undefined || this._argPath === "CREATE") {
                this._argPath = "";
            }
            // const sInvoiceID = aInvoice[0];
            this.appState.loadInvoice({
                GV_INVOICE_NUM: this._argPath,
                GV_INV_CAT: "PAYR"
            })
                .then(oAction => {
                    if (oAction.responseCode === "ERROR") {
                        MessageBox.error(oAction.responseMessage, {
                            onClose: () => {
                                this.handleExit();
                            },
                            styleClass: this.contentDensityClass
                        });
                        return null;
                    }

                    this.appState.view.createViewBusy = true;
                    this.appState.view.createViewBusy = false;
                    this.appState.view.attachmentSectionBusy = false;
                    sap.ui.getCore().fileUploadArr = [];
                    this.attachmentSyncer();
                    this.appState.invDoc.header.invCategory = "PAYR";
                    debugger
                    if (this.appState.invDoc.header.invType === "INV" && this._argPath === "") {
                        var oselectRadioButton1 = this.getView().byId("rb4");
                        oselectRadioButton1.setSelected(true);
                        this.handleSelectCreditPaymentFlag("X", "crdttrmFlg");
                    } else {
                        if (this.appState.invDoc.header.crdttrmFlg === "X") {
                            var oselectcrdttrmFlg = this.getView().byId("rb4");
                            oselectcrdttrmFlg.setSelected(true);
                            this.handleSelectCreditPaymentFlag("X", "crdttrmFlg");
                        }
                        if (this.appState.invDoc.header.duedateFlg === "X") {
                            var oselectduedateFlg = this.getView().byId("rb5");
                            oselectduedateFlg.setSelected(true);
                            this.handleSelectCreditPaymentFlag("X", "duedateFlg");
                        }
                    }
                    this.gvtrmode = "";
                    if (this._argPath !== "") {
                        this.gvtrmode = "E";
                    }
                    this.getInvType(this.gvtrmode);
                    this.getVendor("");
                    if (this._argPath === "") {
                        this.appState.pimode = "";
                        this.appState.invDoc.total.netPayment.$mobx.values.preGstAmt.value = "0.00";
                        this.appState.invDoc.total.netPayment.$mobx.values.gstAmt.value = "0.00";
                        this.appState.invDoc.total.netPayment.$mobx.values.postGstAmt.value = "0.00";
                        this.getView().getModel().refresh(true);
                    }

                    this.getView().getModel().refresh(true);
                    this.getPurchGrp(this.gvtrmode);
                    this.getcompanyCode();
                    // this.appState.view.defaultextagency = false;
                    if (this.appState.invDoc.header.purchGrp === "" || this.appState.invDoc.header.purchGrp ===
                        undefined) {
                        this.appState.invDoc.header.purchGrp = this.appState.defaultPurchaseGrp;
                    }
                    if (this.appState.invDoc.header.invType !== "PI" && this._argPath === "") {
                        this.appState.invDoc.header.invRefdate = "";
                    }
                    this.gvMode = this.getActionField(oAction.responseData, "GV_TR_MODE");
                    this.appState.moreInfo = this.gvMode;
                    // this.appState.view.txtSubmit = "Submit";
                    this._setDefaultFooterButtonStates();
                    var data = this.getView().getModel("help").getData().ButtonGroups;
                    var sRequestor = this.appState.view.buttonGroup.Type;
                    var sType = this.appState.view.buttonGroup.Group;
                    var result = data.filter(function (e) {
                        return e.Type.includes(sRequestor) && e.Group.includes(sType);
                    });
                    for (var i = 0; i < result[0].Buttons.length; i++) {
                        this.getView().byId(result[0].Buttons[i].Button).setVisible(true);
                    }
                    if (this.appState.invDoc.header.invId === "") {
                        this.getView().byId("btnCancel").setVisible(false);
                    }
                    // if (this.appState.invDoc.header.rerouteInd === "") {
                    //     this.getView().byId("btnRequestCancel").setVisible(false);
                    // }

                    if (this.appState.userIsFvo === true) {
                        if (this.appState.invDoc.header.invType === "PI" && this.appState.invDoc.header.purchGrp !==
                            "UTY") {
                            this.getView().byId("btnSubmit").setVisible(true);
                        } else {
                            this.getView().byId("btnSubmit").setVisible(false);
                        }
                    }
                    this.btnCanceldisable = "";
                    if (result[0].Group === "FV1") {
                        this.getView().byId("btnSubmit").setVisible(false);
                    } else if (result[0].Group === "10") {
                        this.appState.view.txtSubmit = "Submit";
                    } else if (result[0].Group === "CN" || result[0].Group === "CNO" || result[0].Group === "SE") {
                        this.btnCanceldisable = "X";
                        this.getView().byId("btnCancel").setVisible(false);
                        if (this.appState.invDoc.header.invType !== "CN") {
                            this.getView().byId("btnSubmit").setVisible(true);
                            this.appState.view.txtSubmit = "OffSet";
                        } else {
                            this.getView().byId("btnSubmit").setVisible(false);
                        }
                    }
                });
        },

        _aFooterButtons: ["btnSave", "btnCancel", "btnSubmit", "btnReroute",
            "btnExit", "btnDelete", "btnPark", "btnRequestCancel"
        ],

        _setDefaultFooterButtonStates: function () {
            this._aFooterButtons.forEach(btn => {
                this.getView().byId(btn).setVisible(false);
                if (btn !== "btnSave") {
                    this.getView().byId(btn).setType("Ghost");
                    this.getView().byId(btn).addStyleClass("jtcInvGhostButton");
                }
            });
            //   this.getView().byId("btnExit").setVisible(true);
        },

        onPressSubmitNode: function (oEvent) {
            const sPath = oEvent.getSource().getBindingContext().getPath();
            const index = sPath.split("/").pop();
            this.appState.view.wfHistoryIndex = parseInt(index, 10);

            // Create Popover locally
            // If warning, dont show
            if (this._oPopoverSubmit !== undefined) {
                this._oPopoverSubmit.destroy();
            }
            const node = oEvent.getSource();
            if (node.getMetadata().getName() === "sap.m.Link" || node.getProperty("state") !== "Warning") {
                this._oPopoverSubmit = sap.ui.xmlfragment("sg.gov.jtc.JTC-InvoiceApp.view.PopoverSubmit", this);
                this.getView().addDependent(this._oPopoverSubmit);
                this._oPopoverSubmit.openBy(oEvent.getSource());
            }
        },

        onMessagePopoverPress: function (oEvent) {
            this._getMessagePopover().openBy(oEvent.getSource());
        },

        _getMessagePopover: function () {

            // create popover lazily (singleton)
            if (!this._oMessagePopover) {
                // create popover lazily (singleton)
                this._oMessagePopover = sap.ui.xmlfragment(this.getView().getId(),
                    "sg.gov.jtc.JTC-InvoiceApp.view.MessagePopover", this);
                this.getView().addDependent(this._oMessagePopover);
            }
            return this._oMessagePopover;
        },

        onDueDateChange: function (oEvent, oID) {

            var bValid = oEvent.getParameter("valid");

            if (!bValid) {
                this.getView().byId(oID).setValueState("Error");
                this.appState.invDoc.header.dueDate = "";
                this.appState.invDoc.header.duedateFlg = "X";
                return;
            } else if (bValid) {
                var date = oEvent.getParameter("newValue");
                this.appState.invDoc.header.dueDate = date;
                this.appState.invDoc.header.duedateFlg = "X";
                this.getView().byId(oID).setValueState("None");
                return;
            }

        },

        onInvRefChange: function (oEvent, oID) {

            var bValid = oEvent.getParameter("valid");

            if (!bValid) {
                this.getView().byId(oID).setValueState("Error");
                this.appState.invDoc.header.invRefdate = "";
                return;
            } else if (bValid) {
                var date = oEvent.getParameter("newValue");
                this.appState.invDoc.header.invRefdate = date;
                this.getView().byId(oID).setValueState("None");
                var today = new Date();
                // MOD- 15.10.2021 Bandana
                // var dd = today.getDate();
                // var mm = today.getMonth() + 1; //January is 0!
                // var yyyy = today.getFullYear();
                var dd = today.getDate().toString();
                var mm = (today.getMonth() + 1).toString(); //January is 0!
                var yyyy = today.getFullYear().toString();
                // MOD- 15.10.2021 Bandana
                if (dd < 10) {
                    dd = '0' + dd;
                }
                if (mm < 10) {
                    mm = '0' + mm;
                }
                var todayDate = yyyy + mm + dd;
                if (this.appState.invDoc.header.invRefdate > todayDate) {
                    if (this.appState.invDoc.header.invType === "INV") {
                        MessageBox.error("Invoice Date cannot be a future date", {
                            styleClass: this.contentDensityClass
                        });
                    } else if (this.appState.invDoc.header.invType === "CN") {
                        MessageBox.error("Credit Note Date cannot be a future date", {
                            styleClass: this.contentDensityClass
                        });
                    }
                    this.appState.invDoc.header.invRefdate = todayDate;
                    return;
                } else {
                    return;
                }
            }
        },

        onBeforeRendering: function () { },

        onAfterRendering: function () {

            this.uploadCollection = this.byId("UploadCollection");
            //var that = this; swami commented on 28/5 as not in used
            this.uploadCollection._oFileUploader.setIconOnly(false);
            this.uploadCollection._oFileUploader.setIconOnly(false);
            this.uploadCollection._oFileUploader.setButtonText("File Upload");
            this.uploadCollection._oFileUploader.setIconFirst(true);
            this.uploadCollection._oFileUploader.setIcon("sap-icon://upload-to-cloud");
            this.uploadCollection._oFileUploader.setStyle("Emphasized");
            this.uploadCollection.addEventDelegate({
                onBeforeRendering: function () {

                    this.uploadCollection._oFileUploader.setIconOnly(false);
                    this.uploadCollection._oFileUploader.setIconOnly(false);
                    this.uploadCollection._oFileUploader.setButtonText("File Upload");
                    this.uploadCollection._oFileUploader.setIconFirst(true);
                    this.uploadCollection._oFileUploader.setIcon("sap-icon://upload-to-cloud");
                    this.uploadCollection._oFileUploader.setStyle("Emphasized");

                    // Support preview new attachment
                    const oFiles = this.uploadCollection.getItems();

                    oFiles
                        .filter(item => item._status === "pendingUploadStatus" && item.getAttributes().length ===
                            1)
                        .forEach(item => {
                            item.addAttribute(
                                new sap.m.ObjectAttribute({
                                    title: "Pending Upload",
                                    text: "Preview",
                                    active: true,
                                    press: this.onReviewFile
                                })
                            );
                        });

                }.bind(this),
                onAfterRendering: function () {
                    $("span[id*='-deleteButton-img']").attr("data-sap-ui-icon-content", "");
                }
            }, this);

            try {
                ["table-po", "table-aor", "tablePostingDetailsNA", "idCreditNotesTable"].forEach(sId => {
                    const oTable = this.getView().byId(sId);
                    if (oTable) {
                        oTable.addEventDelegate({
                            onAfterRendering: function () {
                                $("span[id*='-imgDel-img']").attr("data-sap-ui-icon-content", "");
                            }
                        });
                    }
                });
            } catch (e) {
                console.error(e);
            }

            const oWorkFlowLog = this.getView().byId("idWorkFlowHistoryLog");
            if (oWorkFlowLog) {
                oWorkFlowLog.addEventDelegate({
                    onAfterRendering: function () {
                        try {
                            if ($("div.sapSuiteUiCommonsMicroProcessFlowContent")[0].scrollWidth !==
                                undefined) {
                                $("div.sapSuiteUiCommonsMicroProcessFlowContent")[0].scrollLeft = $(
                                    "div.sapSuiteUiCommonsMicroProcessFlowContent")[0].scrollWidth -
                                    200;
                            }
                        } catch (e) {
                            console.error(e);
                        }
                    }
                });
            }

            const oInputAor = this.getView().byId("in-aor");
            const oProcessController = this;
            if (oInputAor) {
                oInputAor.addEventDelegate({
                    onAfterRendering: function () {
                        try {
                            $("input[id*='in-aor']").first().unbind("dblclick").dblclick(function () {
                                let sAorNo = this.value;
                                if (sAorNo) {
                                    sAorNo = sAorNo.trim();
                                    oProcessController.navToRelatedDocument("AOR", sAorNo, "");
                                }
                            });
                        } catch (e) {
                            console.error(e);
                        }
                    }
                });
            }

            //Swami 16.07.2020 Link Inv
            const oInputLinkInv = this.getView().byId("in-linkInv");
            var oProcessControllerInv = this;
            if (oInputLinkInv) {
                oInputLinkInv.addEventDelegate({
                    onAfterRendering: function () {
                        try {
                            $("input[id*='in-linkInv']").first().unbind("dblclick").dblclick(
                                function () {
                                    let sLinkInvNo = this.value;
                                    //let sLinkInvNo = oProcessControllerInv.appState.invDoc.header.linkInvoiceId;
                                    sLinkInvNo = oProcessControllerInv.appState.invDoc.linkedInv[0].invoiceId;
                                    if (sLinkInvNo) {
                                        sLinkInvNo = sLinkInvNo.trim();
                                        oProcessControllerInv.navToRelatedDocument("INV",
                                            sLinkInvNo,
                                            "");
                                    }
                                });
                        } catch (e) {
                            console.error(e);
                        }
                    }
                });
            }
        },

        attachmentSyncer: function () {
            mobx.autorun(() => {
                const attachments = this.appState.invDoc.attachments.map(att => att);
                this.syncUploadCollectionItems(attachments);
            }, {
                name: "Attachment/UploadCollection Sync"
            });
        },

        getUpdatedAttachmentList: function () {
            let oldAttachments = _.cloneDeep(this.appState.invDoc.attachments.toJS()).map(o => _.omit(o, "__metadata"));
            const oUploadCollection = this.getView().byId("UploadCollection");
            const aUploadItems = oUploadCollection.getItems();
            const aUploadIds = aUploadItems.map(item => {
                try {
                    return item.getDocumentId();
                } catch (e) {
                    return "";
                }
            });
            return _.filter(oldAttachments, att => {
                return _.findIndex(aUploadIds, id => id === att.Zattchid) > -1;
            });
        },

        // Attachment
        handleAttachment: function (oEvent) {
            var visible = this.getView().byId("idAttachmentBox");
            switch (visible.getVisible()) {
                case false:
                    visible.setVisible(true);
                    break;
                case true:
                    visible.setVisible(false);
                    break;
                default:
                    visible.setVisible(false);
                    break;
            }
        },

        getLink: function (oEvent) {
            var source = oEvent.getSource();
            var context = source.getBindingContext("att");
            var sPath = context.getPath();
            const oAttachment = this._oAttachmentModel.getProperty(sPath);

            var link =
                `/sap/opu/odata/sap/ZMMP_INV_ODATA_SRV/FileContentSet(ObjNo='${oAttachment.ObjNo}',Zattchid='${oAttachment.Zattchid}')/$value`;
            window.open(link, "_blank");
        },

        syncUploadCollectionItems: function (aAttachments) {
            const oUploadCollection = this.getView().byId("UploadCollection");
            if (!oUploadCollection) {
                console.error("UploadCollection control not found. This is unexpected.")
                return;
            }
            this.appState.view.attachmentSectionBusy = true;
            oUploadCollection.removeAllItems().forEach(removed => {
                removed.destroy();
            });
            aAttachments.forEach((att, index) => {
                const sId = this.getView().createId("att-" + index.toString());
                const itemControl = this.getView().byId(sId);
                if (itemControl) {
                    itemControl.destroy();
                }
                oUploadCollection.addItem(new sap.m.UploadCollectionItem(sId, {
                    documentId: att.Zattchid,
                    fileName: att.Zfname,
                    mimeType: att.Filetype,
                    url: att.__metadata.media_src,
                    statuses: [
                        new sap.m.ObjectStatus({
                            title: "Status",
                            text: "Uploaded"
                        })
                    ]
                }));
            });
            this.appState.view.attachmentSectionBusy = false;
        },

        handleFileNameLength: function (oEvent) {

            MessageBox.error("Uploading of file(s) with folder and filename exceeding " + this.appState.aux.fileLength +
                " characters is not allowed.", {
                styleClass: this.contentDensityClass
            });
            return;
        },
        onFileSizeExceed: function (oEvent) {

            MessageBox.error("Attachment uploaded exceeds the maximum filesize limit of " + this.appState.aux.fileSize +
                " MB.", {
                styleClass: this.contentDensityClass
            });
            return;
        },

        // Function to handle link to radio button selection and changes //

        handleSelectLinkToRadioButton: function (bSelected, sLinkTo) {

            this.appState.invDoc.systemMessages = "";
            if (sLinkTo === "NA") {
                this.appState.invDoc.header.expenseType = "NA"; //Temporarily commented on 04.08.2020 as requested
                this.appState.invDoc.header.subexpenseType = "NA";
            } else {
                //swami 15.07.2020 reset default as requested
                this.appState.invDoc.header.expenseType = ""; //Temporarily commented on 04.08.2020 as requested
                this.appState.invDoc.header.subexpenseType = "";
            }

            if (this.appState.invDoc.header.invType === "PI") {
                this.appState.invDoc.header.gstAmtRx = "";
                this.appState.invDoc.header.postGstAmt = "";
                this.appState.invDoc.header.sgdEquiv = "";
                this.appState.invDoc.header.preGstAmtRx = "";
            }
            if (!bSelected) {
                this.previousLinkTo = sLinkTo;
                return;
            }

            debugger
            //I-CR323
            this.appState.sethideAAInsToFin(this.appState.invDoc.header.invCategory, sLinkTo, this.appState.invDoc.header.instFin);

            let prevProcurementDetailsCount = 0;
            switch (this.previousLinkTo) {
                case "POWO":
                    prevProcurementDetailsCount = this.appState.invDoc.linkPo.po.length;
                    break;
                case "AOR":
                    prevProcurementDetailsCount = this.appState.invDoc.linkAor.filter(aor => aor.banfn !== "").length;
                    break;
                case "NA":
                    prevProcurementDetailsCount = this.appState.invDoc.linkNa.filter(na => na.accntAssign !== "").length;
                    break;
                default:
                    //Do nothing
                    break;
            }

            const dialog = new sap.m.Dialog({
                title: "Change Procurement Details",
                type: "Message",
                content: new sap.m.Text({
                    text: `Changing link from ${this.previousLinkTo === "NA" ? "Others" : this.previousLinkTo} to ${sLinkTo === "NA" ? "Others" : sLinkTo} will delete the current procurement/posting information. Do you want to continue?`
                }),
                beginButton: new sap.m.Button({
                    text: "Continue",
                    press: function () {
                        this.appState.invDoc.header.linkInvoice = sLinkTo;
                        // this._uiState.updateLinkTo(sLinkTo);
                        dialog.close();
                        //BOI Swami 5/6/2020 for auto add row for AOR & NR as requested by Vivien
                        this.handleAddAutoPostingAORNA(sLinkTo);
                        //EOI Swami 5/6/2020 for auto add row for AOR & NR as requested by Vivien

                    }.bind(this)
                }),
                endButton: new sap.m.Button({
                    text: "Cancel",
                    press: function () {
                        //Revert to previously selected radio button
                        const rbgLinkTo = this.getView().byId("rbg-linkto");
                        if (rbgLinkTo) {
                            rbgLinkTo.setSelectedIndex(this.appState.view.linkEntry.index);
                        }
                        dialog.close();
                    }.bind(this)
                }),
                afterClose: function () {
                    dialog.destroy();
                }
            }).addStyleClass(this.contentDensityClass);
            this.appState.view.disablecompcode = true;
            this.appState.invDoc.header.extAgcRefno = "";
            if (this.appState.invDoc.header.compCode === "JTC9" && sLinkTo === "NA") {
                this.appState.view.defaultextagency = true;
            } else {
                this.appState.view.defaultextagency = false;
            }

            // this.getView().byId("selCompanyCode").setValue(this.appState.invDoc.header.compCode);

            if (prevProcurementDetailsCount > 0) {
                dialog.open();
            } else {
                this.appState.invDoc.header.linkInvoice = sLinkTo;
                //BOI Swami 5/6/2020 for auto add row for AOR & NR as requested by Vivien
                this.handleAddAutoPostingAORNA(sLinkTo);
                //EOI Swami 5/6/2020 for auto add row for AOR & NR as requested by Vivien
            }
        },

        handlechangecompCode: function () {
            if (this.appState.invDoc.header.compCode === 'JTC9' && this.appState.invDoc.header.linkInvoice === "NA") {
                this.appState.view.defaultextagency = true;
            } else {
                this.appState.view.defaultextagency = false;
            }
            if (this.appState.invDoc.header.purchGrp === "UTY" && this.appState.invDoc.header.utilAccountNo !== "") {
                this.appState.loadAORUTY(this.appState.invDoc.header.utilAccountNo);
            }
        },

        handlechangecreditterm: function (oEvent) {
            if (this.appState.invDoc.header.invType === "INV") {
                var oselectRadioButton1 = this.getView().byId("rb4");
                oselectRadioButton1.setSelected(true);
                this.handleSelectCreditPaymentFlag(" ", "crdttrmFlg");
            } else {
                this.appState.invDoc.header.crdttrmFlg = "";
            }
        },

        // Function to handle type change between PI, INV and CN //
        handleType: function (oEvent) {
            this.getPurchGrp();
            this.getView().byId("sel-type").setValueState(sap.ui.core.ValueState.None);
            if (this.appState.invDoc.header.invType === "INV") {
                var oselectRadioButton1 = this.getView().byId("rb4");
                oselectRadioButton1.setSelected(true);
                this.handleSelectCreditPaymentFlag(" ", "crdttrmFlg");
            } else {
                this.appState.invDoc.header.crdttrmFlg = "";
            }
            if ((this.appState.invDoc.header.invType === "INV" || this.appState.invDoc.header.invType === "PI") && this
                .appState.invDoc.header.purchGrp !== "UTY") {
                this.getView().byId("btnReroute").setVisible(true);
            }
            if (this.appState.invDoc.header.invType === "CN" && this.appState.invDoc.header.invoiceReference !== "") {
                this.getView().byId("btnReroute").setVisible(false);
                this.getView().byId("btnRequestCancel").setVisible(false);
            }
            this.appState.invDoc.header.gstAmtRx = "";
            this.appState.invDoc.header.postGstAmt = "";
            this.appState.invDoc.header.sgdEquiv = "";
            this.appState.invDoc.header.preGstAmtRx = "";
            this.handlechangecompCode();
            this.appState.view.disablecompcode = true;
            // Bandana 11.06.2021
            if (this.appState.userIsFvo === true && this.appState.invDoc.header.invType !== "PI" && this.appState.invDoc
                .header.purchGrp !== "UTY") {
                var oDesc = this.appState.userStore.fullnameOf(this.appState.invDoc.header.requestor);
                this.appState.invDoc.remarks =
                    "<Officer Name> please check the Payment Request details against the invoice. For your info, invoices outstanding for > 14 days from invoice date as at end of Friday will be escalated to Directors or above. Attached invoice is received from <Officer Name> on <Date>.";
            } else {
                this.appState.invDoc.remarks = "";
            }
            // Bandana 11.06.2021
            if (this.appState.userIsFvo === true) {
                if (this.appState.invDoc.header.invType === "PI" && this.appState.invDoc.header.purchGrp !== "UTY") {
                    this.getView().byId("btnSubmit").setVisible(true);
                    this.appState.view.txtSubmit = "Submit";
                } else {
                    this.getView().byId("btnSubmit").setVisible(false);
                }
            }

            if (this.appState.userIsFvo === true) {
                if (this.appState.invDoc.header.purchGrp === "UTY") {
                    this.getView().byId("btnPark").setVisible(true);
                    this.getView().byId("btnDelete").setVisible(true);
                    this.getView().byId("btnSave").setVisible(true);
                    this.getView().byId("btnReroute").setVisible(false);
                    this.getView().byId("btnSubmit").setVisible(false);
                } else {
                    this.getView().byId("btnPark").setVisible(false);
                    this.getView().byId("btnDelete").setVisible(false);
                    this.getView().byId("btnSave").setVisible(true);
                    this.getView().byId("btnReroute").setVisible(true);
                }
            }
        },

        handlePurchGrp: function (e) {
            //{I-ITS-113944:PG group validate on reroute
            var u = e.getSource();            
            if (u.getSelectedItem()) {
            } else {
                u.setValue("");                
                MessageBox.error("Invalid input value");                
            }
            //}I-ITS-113944
            
            this.getPurchGrp();
            if (this.appState.userIsFvo === true) {
                if (this.appState.invDoc.header.purchGrp === "UTY") {
                    this.getView().byId("btnPark").setVisible(true);
                    this.getView().byId("btnDelete").setVisible(true);
                    this.getView().byId("btnSave").setVisible(true);
                    this.getView().byId("btnReroute").setVisible(false);
                    this.getView().byId("btnSubmit").setVisible(false);
                } else {
                    this.getView().byId("btnPark").setVisible(false);
                    this.getView().byId("btnDelete").setVisible(false);
                    this.getView().byId("btnSave").setVisible(true);
                    this.getView().byId("btnReroute").setVisible(true);
                    if (this.appState.invDoc.header.invType === "PI") {
                        this.getView().byId("btnSubmit").setVisible(true);
                        this.appState.view.txtSubmit = "Submit";
                    }
                }
            }
            // else {
            //     if (this.appState.userIsIao === true && this.appState.userIsRo === true) {
            //         if (this.appState.invDoc.header.purchGrp === "UTY") {
            //             this.getView().byId("btnSubmit").setVisible(false);
            //             this.getView().byId("btnSave").setVisible(false);
            //             this.getView().byId("btnReroute").setVisible(false);
            //         } else {
            //             this.getView().byId("btnSubmit").setVisible(true);
            //             this.getView().byId("btnSave").setVisible(true);
            //             this.getView().byId("btnReroute").setVisible(true);
            //         }
            //     }
            // }
        },
        // Function to handle change in exchange rate value when currency is other than SGD //
        handleChangeExchangeRate: function (exchangeRate) {

            var amount = parseFloat(this._oLocalModel.getProperty("/AmountBeforeGst")) || 0;
            if (this.appState.invDoc.header.invType === "PI") {
                var oValuePreGST = this.getView().byId("ValuePreGST").getValue();
                amount = oValuePreGST;
            }
            const sgdEquivalent = this.getSgdEquivalentString(exchangeRate, amount);
            this._oLocalModel.setProperty("/ExchangeRate", exchangeRate);
            this._oLocalModel.setProperty("/SgdEquivalentRate", sgdEquivalent);
            var a = parseFloat(sgdEquivalent, 10).toFixed(2).replace(/(\d)(?=(\d{3})+\.)/g, "$1,").toString();
            var oSgdEquiv = this.getView().byId("SGDEquivalent");
            oSgdEquiv.setValue(a);
            if (this.appState.invDoc.header.linkInvoice === "NA" && this.appState.invDoc.header.invType ===
                "PI") {
                var oValueSgdEquiv = this.getView().byId("ValueSgdEquiv");
                oValueSgdEquiv.setValue(a);
            }
            if (this.appState.invDoc.header.linkInvoice === "AOR" && this.appState.invDoc.header.invType ===
                "PI") {
                var oValueSgdEquivAOR = this.getView().byId("ValueSgdEquivAOR");
                oValueSgdEquivAOR.setValue(a);
            }
            this.appState.invDoc.creditNotes.clear(); //{I-ITS-51187
        },

        getPurchGrp: function (oTRmode) {
            this.appState.loadPurchaseGrp({
                gvTrmode: oTRmode
            })
                .then(oAction => {
                    var oPurchGrpModel = this.getModel("PurchGrp");
                    oPurchGrpModel.setSizeLimit(1000);
                    oPurchGrpModel.setData(oAction);
                    this.test = oAction;
                });
        },

        // Function to calculate sgd equivalent when currency is other than SGD //
        getSgdEquivalentString: function (sExchangeRate, sAmount) {
            const newExchangeRate = parseFloat(sExchangeRate) || 0;
            const amount = parseFloat(sAmount) || 0;
            return (amount * newExchangeRate).toString(10);
        },

        onPreGSTChange: function () {
            // this.getView().getModel().refresh(true);
            // MOD006 - bandana - 31 05 2021
            if (this.appState.invDoc.header.invType === "CN" && this.appState.invDoc.header.postGstAmt > 0) {
                MessageBox.error("Credit Note should have a negative net amount.", {
                    styleClass: this.contentDensityClass
                });
            } else if (this.appState.invDoc.header.invType === "INV" && this.appState.invDoc.header.postGstAmt < 0) {
                MessageBox.error("Invoice should have a positive net amount.", {
                    styleClass: this.contentDensityClass
                });
            }
            // MOD006 - bandana - 31 05 2021
        },

        // Function to calculate sgd equivalent when currency is other than SGD //
        onChangePreGST: function (oEvent) {

            var oValueBeforeGST = oEvent.getParameter("newValue");
            var oGST = this.appState.invDoc.header.gstAmt;
            var oValueAfterGST = this.getView().byId("AfterGSTAmount");
            oValueAfterGST.setText(+oValueBeforeGST + +oGST);
            var oValuePostGst = +oValueBeforeGST + +oGST;
            if (!this.appState.invDoc.header.exRate) {
                this.appState.invDoc.header.sgdEquiv = "";
            }
        },

        // Function to calculate sgd equivalent when currency is other than SGD //
        onChangeGST: function (oEvent) {
            var oValueBeforeGST = this.appState.invDoc.header.preGstAmt;
            var oGST = oEvent.getParameter("newValue");
            var oValueAfterGST = this.getView().byId("AfterGSTAmount");
            oValueAfterGST.setText(+oValueBeforeGST + +oGST);
            var oValuePostGst = +oValueBeforeGST + +oGST;
        },

        handleAddAutoPostingAORNA: function (sLinkTo) {
            //bug fixed by swami on 03.07.2020
            if (sLinkTo === "AOR") {
                this.appState.addBlankAor(sLinkTo);
                //this.appState.handleDeleteNALine();
            } else if (sLinkTo === "NA") {
                this.appState.addBlankOthers(sLinkTo);
                this.appState.removeAor(0);
            }
        },
        handleAddPostingDetailNA: function (oEvent) {
            this.appState.addBlankOthers();
        },

        getVendorDialog: function () {
            var oView = this.getView();
            if (!this._valueHelpDialogVendor) {
                this._valueHelpDialogVendor = sap.ui.xmlfragment(
                    "sg.gov.jtc.JTC-InvoiceApp.view.ValueHelpVendor", this);
                oView.addDependent(this._valueHelpDialogVendor);
            }
            return this._valueHelpDialogVendor;
            // });
        },

        _onInputValueHelpVendor: function (oEvent) {
            this.getVendor("");
            this.getVendorDialog().open();
        },

        handleSearchVendor: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var filters = [];
            if (sValue !== undefined) {
                var filter = [new sap.ui.model.Filter("stcd1", sap.ui.model.FilterOperator.Contains, sValue),
                new sap.ui.model.Filter("lifnr", sap.ui.model.FilterOperator.Contains, sValue),
                new sap.ui.model.Filter("name", sap.ui.model.FilterOperator.Contains, sValue)
                ];
                filters = new sap.ui.model.Filter(filter, false);
            }
            if (sValue === undefined) {
                var oBinding = sap.ui.getCore().byId("vh-table-vendor").getBinding("items");
                oBinding.filter(null);
            } else {
                var oBinding = oEvent.getParameter("itemsBinding");
                oBinding.filter([filters]);
            }

        },

        handleSuggestionVendor: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oVendorModel = this.getModel("VendorVH");
            var data = oVendorModel.getData();
            var sValue_low = sValue.toLowerCase();
            var sValue_high = sValue.toUpperCase();
            var result = data.filter(function (e) {
                return e.name.includes(sValue_low) || e.name.includes(sValue_high);
            });
            this.getView().getModel("VendorSugg").setData(result);
            if (sValue === "") {
                this.appState.invDoc.header.vendorId = "";
                this.appState.invDoc.header.vendorName = "";
                this.appState.invDoc.header.vendorNameInt = "";
                this.appState.invDoc.header.vendorUen = "";
            }
        },

        onChangeVendor: function (oEvent) {
            var oVendorModel = this.getModel("VendorVH");
            var data = oVendorModel.getData();
            var sValue = oEvent.getParameter("value");
            var sValue_low = sValue.toLowerCase();
            var sValue_high = sValue.toUpperCase();
            var result = data.filter(function (e) {
                return e.name.includes(sValue_low) || e.name.includes(sValue_high);
            });
            this.appState.invDoc.header.vendorId = result[0].lifnr;
            this.appState.invDoc.header.vendorName = result[0].name;
            this.appState.invDoc.header.vendorNameInt = result[0].name;
            this.appState.invDoc.header.vendorUen = result[0].stcd1;
        },

        onVendorSugItemSelect: function (oEvent) {
            if (oEvent.getParameters().selectedItem !== null) {
                var id = oEvent.getParameters().selectedItem.getBindingContext("VendorSugg").getObject().lifnr;
                var nameint = oEvent.getParameters().selectedItem.getBindingContext("VendorSugg").getObject().name;
                var name = oEvent.getParameters().selectedItem.getBindingContext("VendorSugg").getObject().name;
                var uen = oEvent.getParameters().selectedItem.getBindingContext("VendorSugg").getObject().stcd1;
                this.appState.invDoc.header.vendorId = id;
                this.appState.invDoc.header.vendorName = name;
                this.appState.invDoc.header.vendorNameInt = nameint;
                this.appState.invDoc.header.vendorUen = uen;
                if (this.appState.invDoc.header.purchGrp === "UTY" && this.appState.invDoc.header.utilAccountNo !== "") {
                    this.appState.loadAORUTY(this.appState.invDoc.header.utilAccountNo);
                }
            }
        },

        getVendor: function (mParameter) {
            this.appState.loadVendor(mParameter)
                .then(oAction => {
                    var oVendorModel = this.getModel("VendorVH");
                    /// oVendorModel.setSizeLimit(10000);
                    oVendorModel.setData(oAction);
                    this.test = oAction;
                });
        },

        getcompanyCode: function (mParameter) {
            this.appState.loadcompanyCode(mParameter)
                .then(oAction => {
                    var ocompCodeModel = this.getModel("CompanyCode");
                    /// oVendorModel.setSizeLimit(10000);
                    ocompCodeModel.setData(oAction);
                    this.test = oAction;
                });
        },

        getInvType: function (oTRmode) {
            this.appState.loadInvType({
                gvTrmode: oTRmode
            })
                .then(oAction => {
                    var oInvtypModel = this.getModel("InvTypeVH");
                    oInvtypModel.setData(oAction);
                    this.test = oAction;
                });
        },

        _setupObservable: function () {
            const oController = this;
            // State
            this._uiState = mobx.observable({
                status: "",
                linkTo: "",
                fvoEditMode: false,
                get fvoOrRoEditMode() {
                    return this.editMode || this.fvoEditMode;
                },
                get editMode() {
                    //return oController._viewModel.getProperty("/editMode");
                    return this.status === "01"; //Draft
                },
                set editMode(value) {
                    oController._viewModel.setProperty("/editMode", value);
                },
                get displayMode() {
                    return !this.fvoOrRoEditMode;
                },
                get naTableMode() {
                    return this.fvoOrRoEditMode ? "Delete" : "None";
                },
                get linkToIndex() {
                    return _.findIndex(oController._oHelpModel.getProperty("/Links"), {
                        Key: this.linkTo
                    });
                },
                na: {
                    amounts: [],
                    get totalAmountBeforeGst() {
                        return _.sum(this.amounts);
                    }
                },
                po: {
                    assignee: [],
                    judgement: [],
                    get relatedContractsVisible() {
                        return this.assigneeTableVisible || this.judgementTableVisible;
                    },
                    get assigneeTableVisible() {
                        return this.assignee.length > 0;
                    },
                    get judgementTableVisible() {
                        return this.judgement.length > 0;
                    }
                },
                eccComputedFields: {
                    GV_PAY_DOCNUM: "",
                    GV_FMAS_POSTDT: "",
                    GV_PAY_CLEARDT: "",
                    GV_PERMIT_PAYEE_NM: "",
                    get gvFmasPostdt() {
                        if (!moment(this.GV_FMAS_POSTDT).isValid()) {
                            return "";
                        }
                        return moment(this.GV_FMAS_POSTDT).format("DD.MM.YYYY");
                    },
                    get gvPayCleardt() {
                        if (!moment(this.GV_PAY_CLEARDT).isValid()) {
                            return "";
                        }
                        return moment(this.GV_PAY_CLEARDT).format("DD.MM.YYYY");
                    }
                },
                permitPayee: "",
                get multiplePayeeButtonVisible() {
                    return this.permitPayee === "";
                },
                multiplePayees: [],
                currency: "SGD",
                get bForeignCurrency() {
                    return this.currency !== "SGD";
                },
                get expenseTypeVisible() {
                    return this.linkTo === "POWO" || this.linkTo === "AOR";
                },
                invoiceId: "",
                _relatedDocuments: [],
                get relatedDocuments() {
                    if (!this.invoiceId) {
                        return [];
                    }
                    oController.invMaintainService.retrieveRelatedDocuments(this.invoiceId)
                        .then((data) => {
                            this._relatedDocuments.replace(JSON.parse(data.results[0].Value));
                        });
                    return this._relatedDocuments;
                }
            });

            // Actions
            this._uiState.na.updateAmounts = mobx.action("na.updateAmounts", (aAmounts) => {
                this._uiState.na.amounts = aAmounts.map((amount) => parseFloat(amount));
            });

            this._uiState.updateLinkTo = mobx.action("updateLinkTo", (sLinkTo) => {
                this._uiState.linkTo = sLinkTo;
            });

            this._uiState.setEditMode = mobx.action("updateEditMode", (bEditMode) => {
                this._uiState.editMode = bEditMode;
            });

            this._uiState.setFvoEditMode = mobx.action("setFvoEditMode", (bFvoEditMode) => {
                this._uiState.fvoEditMode = bFvoEditMode;
            });

            this._uiState.po.setAssignee = mobx.action("setAssignee", (aAssignee) => {
                this._uiState.po.assignee = aAssignee;
                this._oPowoModel.setProperty("/Assignee", aAssignee);
            });

            this._uiState.po.setJudgement = mobx.action("setJudgement", (aJudgement) => {
                this._uiState.po.judgement = aJudgement;
                this._oPowoModel.setProperty("/Judgement", aJudgement);
            });

            this._uiState.resetState = mobx.action("resetSate", () => {
                const uiState = this._uiState;
                uiState.linkTo = "";
                uiState.na.amounts = [];
                uiState.po.assignee = [];
                uiState.po.judgement = [];
            });

            this._uiState.updateEccComputedField = mobx.action("updateEccComputedField", (sPath, sValue) => {
                const eccComputedFields = this._uiState.eccComputedFields;
                if (_.has(eccComputedFields, sPath)) {
                    _.set(eccComputedFields, sPath, sValue);
                }
            });

            this._uiState.updatePermittedPayee = mobx.action("updatePermittedPayee", sPermittedPayee => {
                this._uiState.permitPayee = sPermittedPayee;
                if (!sPermittedPayee) {
                    this._uiState.eccComputedFields.GV_PERMIT_PAYEE_NM = "Multiple payees";
                }
            });

            this._uiState.updateMultiplePayees = mobx.action("updateMultiplePayees", aMultiplePayees => {
                this._uiState.multiplePayees.replace(_.clone(aMultiplePayees));
            });

            this._uiState.updateCurrency = mobx.action("updateCurrency", sCurrency => {
                this._uiState.currency = sCurrency;
            });

            // Reactions
            this._disposeLinkWatcher = mobx.reaction(
                () => {
                    return this._uiState.linkTo;
                },
                (sLinkTo) => {
                    this._oLocalModel.setProperty("/LinkInvoiceTo", sLinkTo);
                    const linkToRadioButtonGroup = this.getView().byId("rbg-linkto");
                    linkToRadioButtonGroup.setSelectedIndex(oController._uiState.linkToIndex);
                    this._refreshProcurementDetails(sLinkTo);

                    if (sLinkTo !== "NA") {
                        if (typeof this._disposeUpdateSum === "function") {
                            this._disposeUpdateSum();
                        }
                        this._uiState.na.amounts = [];
                    }

                    if (sLinkTo !== "POWO") {
                        this._disposePowoRx();
                        this._uiState.po.assignee = [];
                        this._uiState.po.judgement = [];
                    }

                    // Setup reactions
                    //const oViewModel = this._viewModel; commented by swami on 31/05 as not in used
                    switch (sLinkTo) {
                        case "POWO":
                            this._showPOWOLink();
                            this._disposeRelatedContractsRx = mobx.autorun(() => {
                                this._oPowoModel.setProperty("/relatedContractsVisible", this._uiState
                                    .po.relatedContractsVisible);
                            }, {
                                name: "updateRelatedContractsVisible"
                            });
                            this._disposeAssigneeRx = mobx.autorun(() => {
                                this._oPowoModel.setProperty("/assigneeTableVisible", this._uiState
                                    .po.assigneeTableVisible);
                            }, {
                                name: "updateAssigneeTableVisible"
                            });
                            this._disposeJudgementRx = mobx.autorun(() => {
                                this._oPowoModel.setProperty("/judgementTableVisible", this._uiState
                                    .po.judgementTableVisible);
                            }, {
                                name: "updateJudgementTableVisible"
                            });
                            break;
                        case "AOR":
                            this._showAORLink();
                            break;
                        case "NA":
                            this._showNALink();
                            this._disposeUpdateSum = mobx.autorun(
                                () => {
                                    console.log("Update Sum:", this._uiState.na.totalAmountBeforeGst);
                                    this._oLocalModel.setProperty("/NATotalAmountBeforeGst", this._uiState
                                        .na.totalAmountBeforeGst);
                                }, {
                                name: "updateNaSum"
                            }
                            );
                            break;
                    }

                }, {
                name: "watchLinkTo"
            }
            );
            this._uiModel = new MobxModel(this._uiState);
            this.getView().setModel(this._uiModel, "ui");
        },

        _refreshProcurementDetails: function (sLinkTo) {
            if (sLinkTo !== "POWO") {
                this._oLocalModel.setProperty("/ToInvoiceLinkPOWO", []);
                const po = this._oPowoModel;
                po.setProperty("/relatedContractsVisible", false);
                po.setProperty("/assigneeTableVisible", false);
                po.setProperty("/judgementTableVisible", false);
                po.setProperty("/Powo", []);
                po.setProperty("/Grse", []);
                po.setProperty("/PowoLink", []);
                po.setProperty("/Assignee", []);
                po.setProperty("/Judgement", []);
            }
            if (sLinkTo !== "AOR") {
                this._oLocalModel.setProperty("/ToInvoiceLinkAOR", []);
            }
            if (sLinkTo !== "NA") {
                this._oLocalModel.setProperty("/ToInvoiceLinkNA", []);
                this._uiState.na.updateAmounts([]);
            }
            this.updateApproversList();
        },

        handleShowCreditNotes: function () {
            // Toggle "Add Credit Note" button visibility
            if (this.appState.invDoc.header.invType === "CN") {
                mobx.set(this.appState.view, "addLnkInvTab", true);
            } else {
                mobx.set(this.appState.view, "addCreditTab", true);
            }
        },

        getPaymentRequest: function (oPurchasingGroup, oInvType) {
            this.appState.loadPaymentRequest({
                purchGrp: oPurchasingGroup,
                invType: oInvType
            })
                .then(oAction => {
                    var oPaymentRequestModel = this.getModel("PaymentRequestVH");
                    oPaymentRequestModel.setData(oAction);
                    this.test = oAction;
                });
        },

        handleSearchVendor: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var filters = [];
            if (sValue !== undefined) {
                var filter = [new sap.ui.model.Filter("stcd1", sap.ui.model.FilterOperator.Contains, sValue),
                new sap.ui.model.Filter("lifnr", sap.ui.model.FilterOperator.Contains, sValue),
                new sap.ui.model.Filter("name", sap.ui.model.FilterOperator.Contains, sValue)
                ];
                filters = new sap.ui.model.Filter(filter, false);
            }
            if (sValue === undefined) {
                var oBinding = sap.ui.getCore().byId("vh-table-vendor").getBinding("items");
                oBinding.filter(null);
            } else {
                var oBinding = oEvent.getParameter("itemsBinding");
                oBinding.filter([filters]);
            }

        },

        handleSearchPaymentRequest: function (oEvent) {
            if (oEvent.getSource().getId() === "idOther") {
                this.sValue = oEvent.getParameter("newValue");
            } else {
                this.searchvendorpayr = oEvent.getParameter("newValue");
            }
            if (this.searchvendorpayr === undefined) {
                this.searchvendorpayr = "";
            }
            if (this.sValue === undefined) {
                this.sValue = "";
            }

            sap.ui.getCore().byId("vh-table-paymentreq").getBinding("items").filter(new Filter({
                filters: [
                    this.getInitialFilter(),
                    this._getFreeText(this.sValue)
                ],
                and: true
            }), FilterType.Application);
        },

        getInitialFilter: function () {
            return new Filter("vendorId", FilterOperator.Contains, this.searchvendorpayr);
        },

        _getFreeText: function (sValue) {
            return new Filter({
                filters: [
                    new Filter("invRefnum", FilterOperator.Contains, sValue),
                    new Filter("description", FilterOperator.Contains, sValue),
                    new Filter("purchGrp", FilterOperator.Contains, sValue),
                    new Filter("vendorNameInt", FilterOperator.Contains, sValue)
                ],
                and: false
            });
        },

        getPaymentDialog: function () {
            var oView = this.getView();
            if (!this._mDialog) {
                this._mDialog = sap.ui.xmlfragment(
                    "sg.gov.jtc.JTC-InvoiceApp.view.dialogCopyPaymentRequest", this);
                this.oPayReqDialog = this._mDialog;
                oView.addDependent(this._mDialog);
            }
            return this._mDialog;
        },

        onCopyPaymentRequest: function (oEvent) {
            var oDesc = this.appState.aux.invoiceType.descriptionOf(this.appState.invDoc.header.invType);
            var oTemp = this.getView().getModel("Temp");
            oTemp.setProperty("/invTypDesc", oDesc);
            this.getPaymentDialog().open();
        },

        onConfirmCopyPaymentRequest: function (oEvent) {
            // var oclonedPAYR = this.getView().byId("clonedPAYR").getValue();
            var oclonedPAYR = sap.ui.getCore().byId("clonedPAYR").getValue();
            this.appState.clonePAYR({
                GV_CLONEINVOICE_NUM: oclonedPAYR,
                GV_INV_TYPE_UI: this.appState.invDoc.header.invType,
                GT_ROLES: this.masterRoles
            })
                .then(oAction => {
                    this.extractAndDisplayActionResponse(oAction);
                    if (oAction.responseCode !== "ERROR") {
                        var oPurchGrpModel = this.getModel("PurchGrp");
                        oPurchGrpModel.setData(oAction);
                        if (this.appState.userIsFvo === true) {
                            if (this.appState.invDoc.header.purchGrp === "UTY") {
                                this.getView().byId("btnPark").setVisible(true);
                                this.getView().byId("btnDelete").setVisible(true);
                                this.getView().byId("btnSave").setVisible(true);
                                this.getView().byId("btnReroute").setVisible(false);
                                this.getView().byId("btnSubmit").setVisible(false);
                            }
                        }
                        this.oPayReqDialog.close();
                    }
                }).catch(this.popupSystemError.bind(this));
        },

        onCloseCloneDialog: function () {
            // this.getView().getModel("inv").setProperty("/invDoc/header/InvoiceReference", null);
            // var approvalDialog = sap.ui.xmlfragment("sg.gov.jtc.JTC-InvoiceApp.view.dialogCopyPaymentRequest", this.getView()
            //     .getController());
            this.oPayReqDialog.close();
        },

        handleCancelSearch: function () {
            this._pDialog.close();
        },

        getPaymentValueDialog: function () {
            var oView = this.getView();
            if (!this._pDialog) {
                this._pDialog = sap.ui.xmlfragment(
                    "sg.gov.jtc.JTC-InvoiceApp.view.ValueHelpPaymentRequest", this);
                oView.addDependent(this._pDialog);
                this.oPayReqValueDialog = this._pDialog;
            }
            return this._pDialog;
            // });
        },

        _onInputValueHelpPaymentRequest: function (oEvent) {
            var oPurchasingGroup = this.appState.invDoc.header.purchGrp;
            var oInvType = this.appState.invDoc.header.invType;
            this.getPaymentRequest(oPurchasingGroup, oInvType);
            this.getPaymentValueDialog().open();
        },

        handleCloseVendor: function (oEvent) {
            // var sFieldId = oEvent.getSource().data("/invDoc/header/vendorId");
            var oField = this.getView().byId("vendorid");
            var oFieldName = this.getView().byId("vendorName");
            const oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                const sPathSelected = oSelectedItem.getBindingContext("VendorVH").getPath();
                const sVendorSelected = this.getModel("VendorVH").getProperty(sPathSelected).lifnr;
                const sVendorNameSelected = this.getModel("VendorVH").getProperty(sPathSelected).name;
                const sVendorUen = this.getModel("VendorVH").getProperty(sPathSelected).stcd1;
                // oField.setText(sVendorSelected);
                oFieldName.setValue(sVendorNameSelected);
                this.appState.invDoc.header.vendorId = sVendorSelected;
                this.appState.invDoc.header.vendorUen = sVendorUen;
                this.appState.invDoc.header.vendorNameInt = sVendorNameSelected;
                // Bandana 01 07 2021 - Getting Focus at start of the text
                var oFocusInfo = oFieldName.getFocusInfo();
                oFocusInfo.cursorPos = 0;
                oFocusInfo.selectionEnd = 0;
                oFocusInfo.selectionStart = 0;
                oFieldName.applyFocusInfo(oFocusInfo);
            }
            this.handleSearchVendor(oEvent);
            if (this.appState.invDoc.header.purchGrp === "UTY" && this.appState.invDoc.header.utilAccountNo !== "") {
                this.appState.loadAORUTY(this.appState.invDoc.header.utilAccountNo);
            }
        },

        //Get fragment by the fragment id and value
        _getFragmentElementById: function (fragmentId, viewElementID) {
            return sap.ui.core.Fragment.byId(this.createId(fragmentId), viewElementID);
        },

        // Bandana 13.06.2021
        // handleClosePaymentRequest: function(oEvent) {
        //     // var sFieldId = oEvent.getSource().data("/invDoc/header/vendorId");
        //     // var oField = this.getView().byId("clonedPAYR");
        //     var oField = sap.ui.getCore().byId("clonedPAYR");
        //     const oSelectedItem = oEvent.getParameter("selectedItem");
        //     if (oSelectedItem) {
        //         const sPathSelected = oSelectedItem.getBindingContext("PaymentRequestVH").getPath();
        //         const sPaymentRequestSelected = this.getModel("PaymentRequestVH").getProperty(sPathSelected).invRefnum;
        //         oField.setValue(sPaymentRequestSelected);
        //     }
        // },

        onPaymentRequestSelect: function (oEvent) {
            var oField = sap.ui.getCore().byId("clonedPAYR");
            // const oSelectedItem = oEvent.getSource;
            // if (oSelectedItem) {
            const sPathSelected = oEvent.getSource().getBindingContext("PaymentRequestVH").getPath();
            const sPaymentRequestSelected = this.getModel("PaymentRequestVH").getProperty(sPathSelected).invRefnum;
            oField.setValue(sPaymentRequestSelected);
            this._pDialog.close();
            // }
        },

        // Bandana 13.06.2021
        handleSelectCreditPaymentFlag: function (bSelected, sFlag) {
            debugger
            // var oFlag = oEvent.getSource().getSelectedIndex();
            switch (sFlag) {
                case "duedateFlg":
                    this.appState.invDoc.header.duedateFlg = "X";
                    this.appState.invDoc.header.crdttrmFlg = "";
                    // this.appState.invDoc.header.creditTerm = "";
                    break;
                case "crdttrmFlg":
                    this.appState.invDoc.header.crdttrmFlg = "X";
                    this.appState.invDoc.header.duedateFlg = "";
                    // this.appState.invDoc.header.dueDate = "";
                    break;
                default:
                    //Do nothing
                    break;
            }
        },

        handleOpenDocument: function (sModule, sDocumentNo) {
            let sDocType = "";
            if (sModule === "GR/SE") {
                const oGrExtra = _.find(this.appState.invDoc.linkPo.grExtra, {
                    grseNum: sDocumentNo
                });
                if (oGrExtra) {
                    sDocType = oGrExtra.doctyp;
                }
            }
            this.navToRelatedDocument(sModule, sDocumentNo, sDocType);
        },

        doActionAppState: function (mParameters) {
            return new Promise((resolve, reject) => {
                if (_.isEmpty(this.appState.invDoc.header)) {
                    reject("Invoic header is blank. Action cannot continue.");
                    return;
                }
                // Initialize Action entity properties
                let oAction = {
                    action: mParameters.action,
                    subAction: mParameters.subAction,
                    requestData: "",
                    responseCode: "",
                    responseMessage: "",
                    responseData: ""
                };

                let aRequestData = [];

                // Header
                aRequestData.push({
                    name: "ZPR_INVOICE",
                    value: JSON.stringify(this.appState.invDoc.header)
                });

                // Table control: Link to NA
                aRequestData.push({
                    name: "GT_FIO_LINK_NA",
                    value: JSON.stringify(this.appState.invDoc.linkNa.toJS())
                });

                // Table control: Link to POWO
                aRequestData.push({
                    name: "GT_TC_POWO",
                    value: JSON.stringify(this.appState.invDoc.linkPo.po.toJS() || [])
                });
                aRequestData.push({
                    name: "GT_TC_GRSE",
                    value: JSON.stringify(this.appState.invDoc.linkPo.gr.toJS() || [])
                });

                // Table control: Link to AOR
                aRequestData.push({
                    name: "GT_TC_AOR",
                    value: JSON.stringify(this.appState.invDoc.linkAor.toJS() || [])
                });

                // Training Information
                aRequestData.push({
                    name: "GT_UTI_FINAL",
                    value: JSON.stringify(this.appState.invDoc.trainingInfo.toJS() || [])
                });

                // Credit notes section
                aRequestData.push({
                    name: "GT_FIO_CREDITNOTES",
                    value: JSON.stringify(this.appState.invDoc.creditNotes.toJS() || [])
                });

                // Remarks as a parameter
                const aRemarksSplit = this.appState.invDoc.remarks.match(/.{1,132}/g) || [];
                const remarksTab = aRemarksSplit.map(function (value) {
                    return {
                        tdformat: "*",
                        tdline: value
                    };
                });
                aRequestData.push({
                    name: "GT_FIO_REMARKS",
                    value: JSON.stringify(remarksTab || [])
                });

                //Remarks as a table of lines of 128 char each
                const sRemarks = this.appState.invDoc.remarks;
                const aRemarkLine128 = sRemarks.match(/.{1,128}/g) || [];
                const aRemarkLineTab = aRemarkLine128.map((remarkLine) => {
                    return {
                        line: remarkLine
                    };
                });
                aRequestData.push({
                    name: "GT_TABLE_LINE2",
                    value: JSON.stringify(aRemarkLineTab)
                });

                // Other global fields for backend program (always sent regardless of action/subAction)
                aRequestData.push(...[{
                    name: "GV_INVOICE_NUM",
                    value: JSON.stringify(this.appState.invDoc.header.invId)
                }, {
                    name: "GV_TR_MODE",
                    value: JSON.stringify("D")
                }, {
                    name: "GV_OK_CODE",
                    value: JSON.stringify(oAction.action)
                }, {
                    name: "GV_FIO_SUBFUNCTION",
                    value: JSON.stringify(oAction.subAction)
                }, {
                    name: "GV_FIO_WILL_UPDATE_POWO",
                    value: JSON.stringify(true)
                }]);

                // Other action parameters specifically for the action to be executed
                _.forOwn(mParameters.actionParameters, (value, key) => {
                    aRequestData.push({
                        name: key,
                        value: JSON.stringify(value)
                    });
                });

                // Convert request data to JSON string
                oAction.requestData = JSON.stringify(aRequestData);
                this.invMaintainService.executeAction(oAction)
                    .then(resolve)
                    .catch(reject);
            });
        },

        getActionField: function (sResponseData, sFieldName) {
            //const aResponseData = JSON.parse(sResponseData);
            //swami 28.09.2020 replace control character
            const aResponseData = JSON.parse(sResponseData.replace(/[^\x20-\x7E]/gmi, ""));
            return JSON.parse(_.chain(aResponseData).find({
                name: sFieldName
            }).get("value", "[]").value());
        },

        extractAndDisplayActionResponse: function (oAction) {

            // console.log(`${oAction.action} response code: `, oAction.responseCode);
            // console.log(`${oAction.action} response message: `, oAction.responseMessage);
            // const aResponseData = JSON.parse(oAction.responseData);
            // console.log(`${oAction.action} response: `, aResponseData);

            if (oAction.responseCode === "ERROR") {
                /*     MessageBox.error(oAction.responseMessage, {
                    styleClass: this.contentDensityClass
                });*/
                let aErrors = this.getActionField(oAction.responseData, "GT_FIO_ACTION_MSG");
                if (aErrors.length < 1) {
                    aErrors.push({
                        type: "E",
                        message: oAction.responseMessage
                    });
                }
                console.log(`${oAction.action} errors: `, aErrors);

                const aMessages = aErrors.map(this.convertToUiMessage.bind(this));
                this.oMessageManager.removeAllMessages();
                this.oMessageManager.addMessages(aMessages);

                //swami 02.08.2020 Multiple error popup
                if (aMessages.length > 1) {
                    if (this._oView.getModel("oMessage")) {
                        this._oView.getModel("oMessage").setProperty("/", aMessages);
                        this.onShowValidationErrorMessage(this);
                    }
                } else {
                    MessageBox.error(oAction.responseMessage, {
                        styleClass: this.contentDensityClass
                    });
                }
                //                
            }
        },

        convertToUiMessage: function (oMessage) {
            let sMessageType = MessageType.None;
            switch (oMessage.type) {
                case "E":
                    sMessageType = MessageType.Error;
                    break;
                case "W":
                    sMessageType = MessageType.Warning;
                    break;
                case "S":
                    sMessageType = MessageType.Success;
                    break;
                case "I":
                    sMessageType = MessageType.Information;
                    break;
                default:
                    sMessageType = MessageType.None;
                    break;
            }

            return new Message({
                type: sMessageType,
                message: oMessage.message,
                processor: this.getOwnerComponent().getModel("inv")
            });
        },

        removeDuplicateMessages: function (oMessageManager) {
            const oMessageModel = oMessageManager.getMessageModel();
            const aUniqueMessages = _.uniqBy(oMessageModel.getData(), "message");
            oMessageManager.removeAllMessages();
            oMessageModel.setData(aUniqueMessages);
        },

        handleGrCheckboxSelectAll: function (oEvent) {
            const sSelected = oEvent.getParameter("selected") ? "X" : "";
            this.appState.invDoc.linkPo.gr.forEach(oGr => {
                oGr.selcl = sSelected;
            });
        },

        afterGrSelectionChanged: function () {
            const oController = this._oView.getController();
            this.appState.updateApproversList();

        },

        handleGrCheckbox: function (oEvent) {
            try {
                const oGr = oEvent.getSource().getBindingContext().getObject();
                if (oGr) {
                    oGr.selcl = oEvent.getParameter("selected") ? "X" : "";
                    //   this.appState.refreshInvoice();
                }
                //{I-ITS-47901 - Auto tick GRSE to fix park issue by Swami 06.06.2021
                this.appState.invDoc.linkPo.gr.forEach(oGr2 => {
                    if (oGr.ebelp === oGr2.ebelp && oGr.mblnr === oGr2.mblnr) {
                        oGr2.sel = "X";
                    } else {
                        oGr2.sel = "";
                    }
                });
                //}I-ITS-47901 - Auto tick GRSE to fix park issue by Swami 06.06.2021
            } catch (e) {
                console.error(e);
            }
            // this.afterGrSelectionChanged();
        },

        handleAddPowo: function (oEvent) {
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/POWOSearch"], function (POWOSearch) {

                if (!this.powoSearch) {
                    this.powoSearch = new POWOSearch();
                }
                // var oVendor = this.getView().byId("vendorid").getText();

                let sRefDocNo = "";
                if (this.appState.invDoc.header.purchGrp === "" || this.appState.invDoc.header.purchGrp ===
                    undefined) {
                    this.appState.invDoc.header.purchGrp = this.appState.defaultPurchaseGrp;
                }

                if (this.appState.invDoc.linkPo.po.length < 1) {
                    sRefDocNo = this.appState.invDoc.header.refDocNo;
                }
                this.powoSearch.open(this.getView(), {
                    PurchasingGroup: this.appState.invDoc.header.purchGrp,
                    VendorID: this.appState.invDoc.header.vendorId,
                    ReferenceDocNumber: sRefDocNo
                }).then(oPowo => {

                    const sPoNumber = _.get(oPowo, "ebeln", "");
                    if (!sPoNumber) {
                        return;
                    }
                    this.appState.addPo_create(sPoNumber)
                        .then((oAction) => {
                            this.extractAndDisplayActionResponse(oAction);
                            // if (oAction.responseCode === "OK") {
                            if (oAction.responseMessage && oAction.responseCode === "OK") {
                                //{I-ITS-49049 - fix 3 issues related to system message by swami - 04.06.2021
                                MessageBox.information(oAction.responseMessage, {
                                    styleClass: this.contentDensityClass
                                });
                                // });
                                //}I-ITS-49049 - fix 3 issues related to system message by swami - 04.06.2021

                            }
                        })
                        .catch(this.popupSystemError.bind(this))
                        .finally(() => {
                            this.removeDuplicateMessages(this.oMessageManager);
                        });
                });
            }.bind(this));
        },

        handleRemovePowo: function (oEvent) {
            //swami 23.11.2020 reset default exp type uat issue
            this.appState.invDoc.header.expenseType = "";
            this.appState.invDoc.header.subexpenseType = "";

            const sPath = oEvent.getParameter("listItem").getBindingContextPath();
            const indexToRemove = parseInt(sPath.split("/").pop(), 10);
            this.appState.removePo(indexToRemove);

        },

        handleAddAor: function () {
            this.appState.addBlankAor();
        },

        handleDeleteAor: function (oEvent) {
            //swami 23.11.2020 reset default exp type uat issue
            this.appState.invDoc.header.expenseType = "";
            this.appState.invDoc.header.subexpenseType = "";

            const sPath = oEvent.getParameters().listItem.getBindingContext().getPath();
            const iIndex = parseInt(sPath.split("/").pop(), 10);
            this.appState.removeAor(iIndex);
            if (this.appState.invDoc.header.invType === "PI") {

            }
        },

        onChangeTaxCode: function (oEvent) {

            //{I-CR333"
            var taxCode = oEvent.getParameter("selectedItem").getBindingContext().getObject("TaxCode").slice(1, 2); //Dropdown
            var currGST = this.appState.aux.gst; //Back end maping table
            this.appState.validateGST(taxCode, currGST);
            //}I-CR333"

            if (this.appState.invDoc.header.invType === "PI") {
                this.appState.updateApproversList();
            }
        },

        popupSystemError: function () {
            const sSystemError = "System error. Try again or contact system administrator.";
            MessageBox.error(sSystemError, {
                styleClass: this.contentDensityClass
            });
            this.oMessageManager.addMessages(new Message({
                type: MessageType.Error,
                message: sSystemError
            }));
        },

        handleOpenDocument: function (sModule, sDocumentNo) {
            let sDocType = "";
            if (sModule === "GR/SE") {
                const oGrExtra = _.find(this.appState.invDoc.linkPo.grExtra, {
                    grseNum: sDocumentNo
                });
                if (oGrExtra) {
                    sDocType = oGrExtra.doctyp;
                }
            }
            this.navToRelatedDocument(sModule, sDocumentNo, sDocType);
        },
        handleValueHelpAor: function (oEvent) {
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for AOR value help cannot be determined.");
                return;
            }
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpAOR"], function (ValueHelpAOR) {
                if (!this.valueHelpAOR) {
                    this.valueHelpAOR = new ValueHelpAOR();
                }
                //Swami 01.10.2020 pur grp parameter is added
                this.valueHelpAOR.open(this.getView(), this.appState.invDoc.header.invId, this.appState
                    .invDoc.header
                    .purchGrp)
                    .then(sAorNo => {
                        if (sourceObject) {
                            sourceObject.banfnRx = sAorNo;
                        }
                    });
            }.bind(this));
        },

        handleValueHelpFundCategory: function (oEvent) {
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for Funding Category value help cannot be determined.");
                return;
            }
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpFundCategory"], function (
                ValueHelpFundCategory) {
                if (!this.valueHelpFundCategory) {
                    this.valueHelpFundCategory = new ValueHelpFundCategory();
                }
                this.valueHelpFundCategory.open(this.getView(), sourceObject.banfn)
                    .then(oFundCategory => {
                        if (sourceObject) {
                            ["assetNo", "subAssetNo", "glAccount", "costCenter", "estateRx",
                                "landRx",
                                "buildingRx",
                                "reobjectentityRx", "imkey", "realEstate"
                            ]
                                .forEach(prop => {
                                    sourceObject[prop] = "";
                                });
                            sourceObject.fundCategory = oFundCategory.ktext;
                            sourceObject.assetNo = oFundCategory.asset;
                            sourceObject.subAssetNo = oFundCategory.assetSubNumber;
                            if (!sourceObject.assetNo) {
                                sourceObject.glAccount = oFundCategory.glAccount;
                                sourceObject.costCenter = oFundCategory.costCenter;
                                if (!sourceObject.costCenter) {
                                    sourceObject.estateRx = oFundCategory.estate;
                                    sourceObject.landRx = oFundCategory.land;
                                    sourceObject.buildingRx = oFundCategory.building;
                                    sourceObject.reobjectentityRx = oFundCategory.reobjectentity;
                                }
                            }

                            // Determine Account Assignment and Real Estate
                            if (sourceObject.assetNo) {
                                sourceObject.accntAssign = "ASSET";
                            } else if (sourceObject.costCenter) {
                                sourceObject.accntAssign = "GLCC";
                            } else {
                                sourceObject.accntAssign = "GLRE";
                            }
                        }
                    });
            }.bind(this));
        },

        onLiveChangeUPPER: function (oEvent) {
            var input = oEvent.getSource();
            input.setValue(input.getValue().toUpperCase());
        },

        handleValueHelpGL: function (oEvent, sLinkInvoice) {
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for GL value help cannot be determined.");
                return;
            }
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpGL2"], function (ValueHelpGL2) {
                if (!this.valueHelpGL2) {
                    this.valueHelpGL2 = new ValueHelpGL2();
                }
                this.valueHelpGL2.open(this.getView(), this.appState.invDoc.header.compCode)
                    .then(sGlAccountNumber => {
                        if (sourceObject) {
                            switch (sLinkInvoice) {
                                case "NA":
                                    sourceObject.glAccount = sGlAccountNumber;
                                    break;
                                case "AOR":
                                    sourceObject.glAccount = sGlAccountNumber;
                                    break;
                                default:
                                    console.error(
                                        `Link Invoice ${sLinkInvoice} not recognized. GL value help failed.`
                                    );
                                    break;
                            }
                        }
                    });
            }.bind(this));
        },

        // Value Help: Cost Center

        handleValueHelpCostCenter: function (oEvent, sLinkInvoice) {
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for Cost Center value help cannot be determined.");
                return;
            }
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpCostCenter2"], function (
                ValueHelpCostCenter2) {
                if (!this.valueHelpCostCenter2) {
                    this.valueHelpCostCenter2 = new ValueHelpCostCenter2();
                }
                this.valueHelpCostCenter2.open(this.getView(), this.appState.invDoc.header.compCode)
                    .then(sCostCenter => {
                        if (sourceObject) {
                            switch (sLinkInvoice) {
                                case "NA":
                                    sourceObject.costCenter = sCostCenter;
                                    break;
                                case "AOR":
                                    sourceObject.costCenter = sCostCenter;
                                    break;
                                default:
                                    console.error(
                                        `Link Invoice ${sLinkInvoice} not recognized. Cost Center value help failed.`
                                    );
                                    break;
                            }
                        }
                    });
            }.bind(this));
        },

        // Value Help: Asset

        handleValueHelpAsset: function (oEvent, sLinkInvoice) {
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for asset value help cannot be determined.");
                return;
            }
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpAsset2"], function (ValueHelpAsset2) {
                "use strict";
                if (!this.valueHelpAsset2) {
                    this.valueHelpAsset2 = new ValueHelpAsset2();
                }
                this.valueHelpAsset2.open(this.getView(), this.appState.invDoc.header.compCode)
                    .then(oAsset => {
                        if (sourceObject) {
                            switch (sLinkInvoice) {
                                case "NA":
                                    sourceObject.assetNo = oAsset.MainAssetNumber;
                                    sourceObject.subAssetNo = oAsset.AssetSubnumber;
                                    break;
                                case "AOR":
                                    sourceObject.assetNo = oAsset.MainAssetNumber;
                                    sourceObject.subAssetNo = oAsset.AssetSubnumber;
                                    break;
                                default:
                                    console.error(
                                        `Result of ValueHelpAsset2 cannot be set correctly. Type ${sLinkInvoice} not recognized.`
                                    );
                                    break;
                            }
                        }
                    });
            }.bind(this));
        },

        //Value Help for Real Estate
        handleValueHelpRE: function (oEvent, sLinkTo) {
            const source = oEvent.getSource();
            const sourceObject = oEvent.getSource().getBindingContext().getObject();
            if (!sourceObject) {
                console.error("Source object for Real Estate value help cannot be determined.");
                return;
            }
            const realEstate = {
                Estate: sourceObject.estate,
                Building: sourceObject.building,
                Land: sourceObject.land,
                RentalObject: sourceObject.reobjectentity
            };
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/RealEstate"], function (RealEstate) {
                if (!this.oRealEstate) {
                    this.oRealEstate = new RealEstate(this.getView());
                }
                this.oRealEstate.openBy(source, this.appState.invDoc.header.compCode, realEstate)
                    .then(retRealEstate => {
                        if (sourceObject) {

                            mobx.set(sourceObject, {
                                estateRx: retRealEstate.Estate,
                                buildingRx: retRealEstate.Building,
                                landRx: retRealEstate.Land,
                                reobjectentityRx: retRealEstate.RentalObject

                            });
                        }
                    });
            }.bind(this));
        },
        onDeleteAttachment: function (oEvent) {
            console.log("Delete Attachment");
            // Upload attachments
            const oFiles = this.uploadCollection.getItems();
            if (oFiles.length !== 0) {
                this.onStartUpload();
            }
        },

        onFileRenamed: function (oEvent) { },

        onUploadComplete: function (oEvent) {
            this.onUploadCompleteBase(oEvent)
                .then(() => {
                    //Any processing after upload, we will put here
                });
        },

        handleDeleteNALine: function (oEvent) {
            //swami 23.11.2020 reset default exp type uat issue
            this.appState.invDoc.header.expenseType = "";
            this.appState.invDoc.header.subexpenseType = "";

            const sPath = oEvent.getParameters().listItem.getBindingContext().getPath();
            const iIndex = parseInt(sPath.split("/").pop(), 10);
            this.appState.removeOthers(iIndex);
            // if (this.appState.invDoc.header.invType === "PI") {
            //     this.onTotal();
            // }

        },

        handleTemplateAOR: function (oEvent) {
            sap.ui.jsfragment("templateFragmentAOR", {
                createContent: function (oController) {
                    const column1 = "banfn";
                    const column2 = "fundCategory";
                    const column3 = "assetNo";
                    const column4 = "subAssetNo";
                    const column5 = "glAccount";
                    const column6 = "costCenter";
                    const column7 = "estate";
                    const column8 = "building";
                    const column9 = "land";
                    const column10 = "reobjectentity";
                    const column11 = "preGstAmt";
                    const column12 = "taxDescr";

                    const aColumns = [{
                        label: "AOR No.",
                        property: column1
                    }, {
                        label: "Fund Category.",
                        property: column2
                    }, {
                        label: "Asset No.",
                        property: column3,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "Sub Asset No.",
                        property: column4,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "GL",
                        property: column5,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "Cost Center",
                        property: column6
                    }, {
                        label: "Business Entity",
                        property: column7
                    }, {
                        label: "Building",
                        property: column8
                    }, {
                        label: "Property",
                        property: column9
                    }, {
                        label: "Rental Object",
                        property: column10
                    }, {
                        label: "Amount (Before GST)",
                        property: "preGstAmtFormatted"
                    }, {
                        label: "Tax Code",
                        property: "taxDescrEnglish"
                    }];

                    const oColMapping = {
                        A: column1,
                        B: column2,
                        C: column3,
                        D: column4,
                        E: column5,
                        F: column6,
                        G: column7,
                        H: column8,
                        I: column9,
                        J: column10,
                        K: column11,
                        L: column12
                    };

                    return new sap.m.Popover({
                        showHeader: false,
                        placement: "Bottom",
                        content: new sap.m.VBox({
                            items: [
                                new FileUploader(this.createId("idUploaderAOR1"), {
                                    uploadUrl: "",
                                    buttonText: "Upload Posting Details",
                                    fileType: "xlsx",
                                    maximumFileSize: 1,
                                    buttonOnly: true,
                                    style: "Transparent",
                                    multiple: false,
                                    icon: "sap-icon://upload",
                                    change: function (e) {
                                        var file = e.getParameter(
                                            "files") && e
                                                .getParameter("files")[0];
                                        if (file && window.FileReader) {
                                            var reader = new FileReader();
                                            reader.onload = function (
                                                event) {
                                                try {
                                                    var data = new Uint8Array(
                                                        event.target
                                                            .result
                                                    );
                                                    var workbook =
                                                        XLSX.read(
                                                            data, {
                                                            type: "array"
                                                        });
                                                    const oExcelData =
                                                        XLSX
                                                            .utils.sheet_to_json(
                                                                workbook
                                                                    .Sheets[
                                                                workbook
                                                                    .SheetNames[
                                                                0
                                                                ]], {
                                                                header: "A"
                                                            });
                                                    let countAOR =
                                                        this.appState
                                                            .invDoc.linkAor
                                                            .length;

                                                    //Use fuzzy logic to convert tax code description to tax code sequence
                                                    //and get the equivalent SAP 2-character tax code
                                                    const aTaxCode =
                                                        mobx.toJS(
                                                            this.appState
                                                                .aux
                                                                .taxCode
                                                                .taxCodes, {
                                                            detectCycles: false
                                                        });
                                                    const
                                                        fuseTaxCode =
                                                            new Fuse(
                                                                aTaxCode, {
                                                                shouldSort: true,
                                                                tokenize: true,
                                                                matchAllTokens: true,
                                                                threshold: 0.6,
                                                                location: 0,
                                                                distance: 100,
                                                                maxPatternLength: 32,
                                                                minMatchCharLength: 1,
                                                                keys: [
                                                                    "TaxCodeDescription"
                                                                ]
                                                            });

                                                    //For each row (except the header) in the excel sheet, create an AOR entry
                                                    const
                                                        oExcelDataCopy =
                                                            _.drop(
                                                                oExcelData
                                                            ); //drop the header row
                                                    const
                                                        oInvoiceLinkAORToAdd =
                                                            _.map(
                                                                oExcelDataCopy,
                                                                (item) => {
                                                                    const
                                                                        step1 =
                                                                            _
                                                                                .mapKeys(
                                                                                    item,
                                                                                    (
                                                                                        value,
                                                                                        key
                                                                                    ) =>
                                                                                        _
                                                                                            .get(
                                                                                                oColMapping,
                                                                                                key,
                                                                                                key
                                                                                            )
                                                                                );
                                                                    const
                                                                        step2 =
                                                                            _
                                                                                .mapValues(
                                                                                    step1,
                                                                                    (
                                                                                        value
                                                                                    ) =>
                                                                                        _
                                                                                            .toString(
                                                                                                value
                                                                                            )
                                                                                );
                                                                    let
                                                                        step3 =
                                                                            _
                                                                                .defaults({},
                                                                                    step2,
                                                                                    this
                                                                                        .appState
                                                                                        .blankOtherEntry
                                                                                );
                                                                    if (
                                                                        step3
                                                                            .assetNo !==
                                                                        ""
                                                                    ) {
                                                                        step3
                                                                            .accntAssign =
                                                                            "ASSET";
                                                                        step3
                                                                            .glAccount =
                                                                            "";
                                                                        step3
                                                                            .costCenter =
                                                                            "";
                                                                        step3
                                                                            .estate =
                                                                            "";
                                                                        step3
                                                                            .building =
                                                                            "";
                                                                        step3
                                                                            .land =
                                                                            "";
                                                                        step3
                                                                            .reobjectentity =
                                                                            "";
                                                                    } else if (
                                                                        step3
                                                                            .glAccount !==
                                                                        ""
                                                                    ) {
                                                                        step3
                                                                            .assetNo =
                                                                            "";
                                                                        step3
                                                                            .subAssetNo =
                                                                            "";
                                                                        if (
                                                                            step3
                                                                                .costCenter !==
                                                                            ""
                                                                        ) {
                                                                            step3
                                                                                .accntAssign =
                                                                                "GLCC";
                                                                            step3
                                                                                .estate =
                                                                                "";
                                                                            step3
                                                                                .building =
                                                                                "";
                                                                            step3
                                                                                .land =
                                                                                "";
                                                                            step3
                                                                                .reobjectentity =
                                                                                "";
                                                                        } else {
                                                                            step3
                                                                                .accntAssign =
                                                                                "GLRE";
                                                                            step3
                                                                                .costCenter =
                                                                                "";
                                                                            // 12.05.2021 - Real Estate Issue
                                                                            if (
                                                                                step3
                                                                                    .realEstate ===
                                                                                ""
                                                                            ) {
                                                                                if (
                                                                                    step3
                                                                                        .estate
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .estate;
                                                                                } else if (
                                                                                    step3
                                                                                        .building
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .building;
                                                                                } else if (
                                                                                    step3
                                                                                        .land
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .land;
                                                                                } else if (
                                                                                    step3
                                                                                        .reobjectentity
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .reobjectentity;
                                                                                }
                                                                            }
                                                                            // 12.05.2021 - Real Estate Issue
                                                                        }
                                                                    }
                                                                    step3
                                                                        .lineNumber =
                                                                        _
                                                                            .toString(++
                                                                                countAOR
                                                                            );
                                                                    step3
                                                                        .itemno =
                                                                        countAOR *
                                                                        10;
                                                                    if (
                                                                        typeof step3
                                                                            .preGstAmt ===
                                                                        "string"
                                                                    ) {
                                                                        step3
                                                                            .preGstAmt =
                                                                            parseFloat(
                                                                                step3
                                                                                    .preGstAmt
                                                                                    .replace(
                                                                                        /,/g,
                                                                                        ""
                                                                                    )
                                                                            );
                                                                    }

                                                                    //fuzzy search, see above definition of fuseTaxCode()
                                                                    //start of change
                                                                    // const
                                                                    //     searchResultTax =
                                                                    //     fuseTaxCode
                                                                    //     .search(
                                                                    //         step3
                                                                    //         .taxDescr
                                                                    //     );

                                                                    const
                                                                        searchResultTax =
                                                                            fuseTaxCode
                                                                                .list.filter(
                                                                                    function (
                                                                                        e
                                                                                    ) {
                                                                                        return e
                                                                                            .TaxCode
                                                                                            .includes(
                                                                                                step3
                                                                                                    .taxDescr
                                                                                            );
                                                                                    });

                                                                    //end of change
                                                                    if (
                                                                        searchResultTax
                                                                    ) {
                                                                        step3
                                                                            .taxDescr =
                                                                            _
                                                                                .get(
                                                                                    searchResultTax,
                                                                                    "0.Sequence",
                                                                                    step3
                                                                                        .taxDescr
                                                                                );
                                                                        step3
                                                                            .taxCode =
                                                                            _
                                                                                .get(
                                                                                    searchResultTax,
                                                                                    "0.TaxCode",
                                                                                    step3
                                                                                        .taxCode
                                                                                );
                                                                    }
                                                                    return step3;
                                                                });

                                                    const linkAor =
                                                        this.appState
                                                            .invDoc.linkAor;
                                                    /* //Swami 19.04.2021 fixed infinite loop
                                                    if (linkAor.length ===
                                                        1) {
                                                        if (!linkAor[0].banfn) {
                                                            this.appState.invDoc
                                                                .linkAor.clear();
                                                        }
                                                    }
                                                    */

                                                    //Swami 19.04.2021 fixed infinite loop    
                                                    //{
                                                    this.appState.invDoc
                                                        .linkAor.clear();
                                                    //} 

                                                    const copyAOR =
                                                        _.cloneDeep(
                                                            mobx.toJS(
                                                                this
                                                                    .appState
                                                                    .invDoc
                                                                    .linkAor
                                                            ));
                                                    const newAOR =
                                                        copyAOR.concat(
                                                            oInvoiceLinkAORToAdd
                                                        );
                                                    this.appState.setLinkAor(
                                                        newAOR);
                                                    //Clear the content of the FileUploader
                                                    this._popoverTemplateAOR
                                                        .getContent()[
                                                        0].getItems()[
                                                        0]
                                                        .clear();
                                                } catch (error) {
                                                    MessageBox.error(
                                                        "Failed to read excel file.", {
                                                        styleClass: this
                                                            .contentDensityClass
                                                    });
                                                }
                                            }.bind(oController);
                                            reader.readAsArrayBuffer(
                                                file);
                                        }
                                        oController._popoverTemplateAOR
                                            .close();
                                    },
                                    typeMissmatch: function (oEvent) {
                                        MessageBox.error(
                                            `${oEvent.getParameter("fileName")} doesn't seem to be an Excel file.`, {
                                            styleClass: this.contentDensityClass
                                        });
                                    }
                                }),
                                new sap.m.Button(this.createId(
                                    "btnDownloadTemplateAOR1"), {
                                    text: "Download Template",
                                    icon: "sap-icon://download",
                                    type: "Transparent",
                                    width: "180px",
                                    press: function (oEvent) {
                                        const aorLines = this.appState.invDoc
                                            .linkAor
                                            .filter(oAor => !_.isEmpty(
                                                oAor.accntAssign))
                                            .map(oAOR => _.pick(oAOR,
                                                aColumns.map(
                                                    c => c.property
                                                )));
                                        new SpreadSheet({
                                            workbook: {
                                                columns: aColumns,
                                                context: {
                                                    sheetName: "Template_Aor"
                                                }
                                            },
                                            dataSource: aorLines,
                                            fileName: "Template_Aor.xlsx"
                                        }).build();
                                    }.bind(oController)
                                }).addStyleClass("jtcInvActionSheetButton")
                            ]
                        }) //.addStyleClass("sapUiContentPadding") swami
                    });
                }
            });
            if (!this._popoverTemplateAOR) {
                this._popoverTemplateAOR = sap.ui.jsfragment("templateFragmentAOR", this);
                this.getView().addDependent(this._popoverTemplateAOR);
            }
            this._popoverTemplateAOR.openBy(oEvent.getSource());
        },

        handleTemplateNA: function (oEvent) {
            sap.ui.jsfragment("templateFragment", {
                createContent: function (oController) {

                    const column1 = "assetNo";
                    const column2 = "subAssetNo";
                    const column3 = "glAccount";
                    const column4 = "costCenter";
                    const column5 = "estate";
                    const column6 = "building";
                    const column7 = "land";
                    const column8 = "reobjectentity";
                    const column9 = "preGstAmt";
                    const column10 = "taxDescr";

                    const aColumns = [{
                        label: "Asset No.",
                        property: column1,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "Sub Asset No.",
                        property: column2,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "GL",
                        property: column3,
                        type: "number",
                        scale: "0"
                    }, {
                        label: "Cost Center",
                        property: column4
                    }, {
                        label: "Business Entity",
                        property: column5
                    }, {
                        label: "Building",
                        property: column6
                    }, {
                        label: "Property",
                        property: column7
                    }, {
                        label: "Rental Object",
                        property: column8
                    }, {
                        label: "Amount (Before GST)",
                        property: "preGstAmtFormatted"
                    }, {
                        label: "Tax Code",
                        property: "taxDescrEnglish"
                    }];

                    const oColMapping = {
                        A: column1,
                        B: column2,
                        C: column3,
                        D: column4,
                        E: column5,
                        F: column6,
                        G: column7,
                        H: column8,
                        I: column9,
                        J: column10
                    };

                    return new sap.m.Popover({
                        showHeader: false,
                        placement: "Bottom",
                        content: new sap.m.VBox({
                            items: [
                                new FileUploader(this.createId("idUploaderNA1"), {
                                    uploadUrl: "",
                                    buttonText: "Upload Posting Details",
                                    fileType: "xlsx",
                                    maximumFileSize: 1,
                                    buttonOnly: true,
                                    style: "Transparent",
                                    multiple: false,
                                    icon: "sap-icon://upload",
                                    change: function (e) {
                                        var file = e.getParameter(
                                            "files") && e
                                                .getParameter("files")[0];
                                        if (file && window.FileReader) {
                                            var reader = new FileReader();
                                            reader.onload = function (
                                                event) {
                                                try {
                                                    var data = new Uint8Array(
                                                        event.target
                                                            .result
                                                    );
                                                    var workbook =
                                                        XLSX.read(
                                                            data, {
                                                            type: "array"
                                                        });
                                                    const oExcelData =
                                                        XLSX
                                                            .utils.sheet_to_json(
                                                                workbook
                                                                    .Sheets[
                                                                workbook
                                                                    .SheetNames[
                                                                0
                                                                ]], {
                                                                header: "A"
                                                            });
                                                    console.log(
                                                        "Excel Upload:",
                                                        oExcelData
                                                    );

                                                    let countNA =
                                                        this.appState
                                                            .invDoc.linkNa
                                                            .length;

                                                    //Use fuzzy logic to convert tax code description to tax code sequence
                                                    //and get the equivalent SAP 2-character tax code
                                                    const aTaxCode =
                                                        mobx.toJS(
                                                            this.appState
                                                                .aux
                                                                .taxCode
                                                                .taxCodes, {
                                                            detectCycles: false
                                                        });
                                                    const
                                                        fuseTaxCode =
                                                            new Fuse(
                                                                aTaxCode, {
                                                                shouldSort: true,
                                                                tokenize: true,
                                                                matchAllTokens: true,
                                                                threshold: 0.6,
                                                                location: 0,
                                                                distance: 100,
                                                                maxPatternLength: 32,
                                                                minMatchCharLength: 1,
                                                                keys: [
                                                                    "TaxCodeDescription"
                                                                ]
                                                            });

                                                    //For each row (except the header) in the excel sheet, create an NA entry
                                                    const
                                                        oExcelDataCopy =
                                                            _.drop(
                                                                oExcelData
                                                            ); //drop the header row
                                                    const
                                                        oInvoiceLinkNAToAdd =
                                                            _.map(
                                                                oExcelDataCopy,
                                                                (item) => {
                                                                    const
                                                                        step1 =
                                                                            _
                                                                                .mapKeys(
                                                                                    item,
                                                                                    (
                                                                                        value,
                                                                                        key
                                                                                    ) =>
                                                                                        _
                                                                                            .get(
                                                                                                oColMapping,
                                                                                                key,
                                                                                                key
                                                                                            )
                                                                                );
                                                                    const
                                                                        step2 =
                                                                            _
                                                                                .mapValues(
                                                                                    step1,
                                                                                    (
                                                                                        value
                                                                                    ) =>
                                                                                        _
                                                                                            .toString(
                                                                                                value
                                                                                            )
                                                                                );
                                                                    let
                                                                        step3 =
                                                                            _
                                                                                .defaults({},
                                                                                    step2,
                                                                                    this
                                                                                        .appState
                                                                                        .blankOtherEntry
                                                                                );
                                                                    if (
                                                                        step3
                                                                            .assetNo !==
                                                                        ""
                                                                    ) {
                                                                        step3
                                                                            .accntAssign =
                                                                            "ASSET";
                                                                        step3
                                                                            .glAccount =
                                                                            "";
                                                                        step3
                                                                            .costCenter =
                                                                            "";
                                                                        step3
                                                                            .estate =
                                                                            "";
                                                                        step3
                                                                            .building =
                                                                            "";
                                                                        step3
                                                                            .land =
                                                                            "";
                                                                        step3
                                                                            .reobjectentity =
                                                                            "";
                                                                    } else if (
                                                                        step3
                                                                            .glAccount !==
                                                                        ""
                                                                    ) {
                                                                        step3
                                                                            .assetNo =
                                                                            "";
                                                                        step3
                                                                            .subAssetNo =
                                                                            "";
                                                                        if (
                                                                            step3
                                                                                .costCenter !==
                                                                            ""
                                                                        ) {
                                                                            step3
                                                                                .accntAssign =
                                                                                "GLCC";
                                                                            step3
                                                                                .estate =
                                                                                "";
                                                                            step3
                                                                                .building =
                                                                                "";
                                                                            step3
                                                                                .land =
                                                                                "";
                                                                            step3
                                                                                .reobjectentity =
                                                                                "";
                                                                        } else {
                                                                            step3
                                                                                .accntAssign =
                                                                                "GLRE";
                                                                            step3
                                                                                .costCenter =
                                                                                "";
                                                                            // 12.05.2021 - Real Estate Issue
                                                                            if (
                                                                                step3
                                                                                    .realEstate ===
                                                                                ""
                                                                            ) {
                                                                                if (
                                                                                    step3
                                                                                        .estate
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .estate;
                                                                                } else if (
                                                                                    step3
                                                                                        .building
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .building;
                                                                                } else if (
                                                                                    step3
                                                                                        .land
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .land;
                                                                                } else if (
                                                                                    step3
                                                                                        .reobjectentity
                                                                                ) {
                                                                                    step3
                                                                                        .realEstate =
                                                                                        step3
                                                                                            .reobjectentity;
                                                                                }
                                                                            }
                                                                            // 12.05.2021 - Real Estate Issue
                                                                        }
                                                                    }
                                                                    step3
                                                                        .lineNumber =
                                                                        _
                                                                            .toString(++
                                                                                countNA
                                                                            );
                                                                    step3
                                                                        .itemno =
                                                                        countNA *
                                                                        10;
                                                                    if (
                                                                        typeof step3
                                                                            .preGstAmt ===
                                                                        "string"
                                                                    ) {
                                                                        step3
                                                                            .preGstAmt =
                                                                            parseFloat(
                                                                                step3
                                                                                    .preGstAmt
                                                                                    .replace(
                                                                                        /,/g,
                                                                                        ""
                                                                                    )
                                                                            );
                                                                    }

                                                                    //fuzzy search, see above definition of fuseTaxCode()
                                                                    // MOD006 - 10.05.2021                                                               // const
                                                                    //     searchResultTax =
                                                                    //     fuseTaxCode
                                                                    //     .search(
                                                                    //         step3
                                                                    //         .taxDescr
                                                                    //     );
                                                                    const
                                                                        searchResultTax =
                                                                            fuseTaxCode
                                                                                .list.filter(
                                                                                    function (
                                                                                        e
                                                                                    ) {
                                                                                        return e
                                                                                            .TaxCode
                                                                                            .includes(
                                                                                                step3
                                                                                                    .taxDescr
                                                                                            );
                                                                                    });
                                                                    // MOD006 - 10.05.2021 
                                                                    if (
                                                                        searchResultTax
                                                                    ) {
                                                                        step3
                                                                            .taxDescr =
                                                                            _
                                                                                .get(
                                                                                    searchResultTax,
                                                                                    "0.Sequence",
                                                                                    step3
                                                                                        .taxDescr
                                                                                );
                                                                        step3
                                                                            .taxCode =
                                                                            _
                                                                                .get(
                                                                                    searchResultTax,
                                                                                    "0.TaxCode",
                                                                                    step3
                                                                                        .taxCode
                                                                                );
                                                                    }
                                                                    return step3;
                                                                });

                                                    //Swami 02.10.2020 to delete empty row        
                                                    const linkNa =
                                                        this.appState
                                                            .invDoc.linkNa;
                                                    if (linkNa.length ===
                                                        1) {
                                                        if (!linkNa[
                                                            0].accntAssign) {
                                                            this.appState
                                                                .invDoc
                                                                .linkNa
                                                                .clear();
                                                        }
                                                    }

                                                    const copyNA =
                                                        _.cloneDeep(
                                                            mobx.toJS(
                                                                this
                                                                    .appState
                                                                    .invDoc
                                                                    .linkNa
                                                            ));
                                                    //start of change
                                                    // const newNA =
                                                    //     copyNA.concat(
                                                    //         oInvoiceLinkNAToAdd
                                                    //     );
                                                    const newNA =
                                                        oInvoiceLinkNAToAdd;
                                                    //end of change
                                                    this.appState.setLinkOthers(
                                                        newNA);

                                                    console.log(
                                                        "Invoice Link NA uploaded:",
                                                        oInvoiceLinkNAToAdd
                                                    );
                                                    //Clear the content of the FileUploader
                                                    this._popoverTemplate
                                                        .getContent()[
                                                        0].getItems()[
                                                        0]
                                                        .clear();
                                                } catch (error) {
                                                    MessageBox.error(
                                                        "Failed to read excel file.", {
                                                        styleClass: this
                                                            .contentDensityClass
                                                    });
                                                }
                                            }.bind(oController);
                                            reader.readAsArrayBuffer(
                                                file);
                                        }
                                        oController._popoverTemplate.close();
                                    },
                                    typeMissmatch: function (oEvent) {
                                        MessageBox.error(
                                            `${oEvent.getParameter("fileName")} doesn't seem to be an Excel file.`, {
                                            styleClass: this.contentDensityClass
                                        });
                                    }
                                }),
                                new sap.m.Button(this.createId(
                                    "btnDownloadTemplate1"), {
                                    text: "Download Template",
                                    icon: "sap-icon://download",
                                    type: "Transparent",
                                    width: "180px",
                                    press: function (oEvent) {
                                        const naLines = this.appState.invDoc
                                            .linkNa
                                            .filter(oNa => !_.isEmpty(
                                                oNa.accntAssign))
                                            .map(oNA => _.pick(oNA,
                                                aColumns.map(
                                                    c => c.property
                                                )));
                                        new SpreadSheet({
                                            workbook: {
                                                columns: aColumns,
                                                context: {
                                                    sheetName: "Template_Others"
                                                }
                                            },
                                            dataSource: naLines,
                                            fileName: "Template_Others.xlsx"
                                        }).build();
                                    }.bind(oController)
                                }).addStyleClass("jtcInvActionSheetButton")
                            ]
                        }).addStyleClass("sapUiContentPadding")
                    });
                }
            });

            if (!this._popoverTemplate) {
                this._popoverTemplate = sap.ui.jsfragment("templateFragment", this);
                this.getView().addDependent(this._popoverTemplate);
            }
            this._popoverTemplate.openBy(oEvent.getSource());

        },

        handleTrainingPress: function (oEvent) {
            // this.handleNotYetImplemented(oEvent);
            sap.ui.require([
                "sg/gov/jtc/JTC-InvoiceApp/controller/TrainingInformation"
            ], function (TrainingInformation) {
                if (!this.trainingInformationDialog) {
                    this.trainingInformationDialog = new TrainingInformation(this.getView());
                }
                const sInvoiceID = this.appState.invDoc.header.invId || "";
                this.trainingInformationDialog.open(sInvoiceID)
                    .then(this.updateTrainingInformation.bind(this));
            }.bind(this));
        },
        updateTrainingInformation: function (aTrainingInfo) {
            // this._oTrainingInformationModel.setProperty("/TrainingInformationInternal", aTrainingInfo);
            // For link to AOR and NA, update sub tables
            this.appState.view.procurementDetailsBusy = true;
            //Swami 19.04.2021 TRGINFO button enable for POWO and AOR
            if (this.appState.invDoc.header.linkInvoice === "NA") {
                this.appState.updateLinkNaWithTraining();
            } else if (this.appState.invDoc.header.linkInvoice === "AOR") {
                this.appState.updateLinkAorWithTraining();
            } else {
                this.appState.updateLinkPowoWithTraining();
            }
            // this._viewModel.setProperty("/procurementDetailsBusy", true);
            // this.executePaiEvent({
            //     GV_OK_CODE: "UTAC",
            //     GV_FIO_SUBFUNCTION: "APPLY_UTI",
            //     GT_UTI_FINAL: aTrainingInfo
            // }).then(this.updateProcurementDetails.bind(this));
        },

        onExit: function () {
            if (this.trainingInformationDialog) {
                this.trainingInformationDialog.destroy(true);
            }
        },

        handleChangeExpenseType: function (oEvent) {
            this.getView().byId("sel-expense-type").setValueState(sap.ui.core.ValueState.None);
            // try {
            //     const oExpenseType = oEvent.getParameter("selectedItem").getBindingContext().getObject();
            //     this.appState.invDoc.header.expenseType = oExpenseType.expenseType;
            //     this.appState.invDoc.header.subexpenseType = oExpenseType.subExpenseType;
            // } catch (e) {
            //     console.error(e);
            // }
        },

        // Save Invoice
        handleSaveInvoice: function (sOperation) {
            if (sOperation === "SAVE") {
                this.handleSaveInvoiceActual();
                return;
            }
            if (sOperation === "SUBMIT" && this.appState.view.offsetButtonVisible && this.appState.view.txtSubmit ===
                "OffSet") {
                this.handleOffsetInvoice();
                return;
            }
            if (sOperation === "SUBMIT") {
                this.handleSubmitInvoiceActual({});
                return;
            }
        },

        handleOffsetInvoice: function () {
            //Popup to confirm
            new Promise((resolve) => {
                MessageBox.confirm("Submit for offset? This will clear any link to PO/AOR/Others.", {
                    actions: ["Continue", "Exit"],
                    onClose: resolve,
                    styleClass: this.contentDensityClass
                });
            }).then(sAnswer => {
                if (sAnswer === "Continue") {
                    this.appState.invDoc.header.linkInvoice = "";
                    if (this.offsetValidation()) {
                        this.doActualOffset();
                    }
                }
            });
        },

        offsetValidation: function () {
            // Validation
            const oMessageManager = this.oMessageManager;
            oMessageManager.removeAllMessages();
            if (this.appState.invDoc.header.linkInvoice === "POWO") {
                const errorMessage = "Invoice linked to PO/WO cannot be submitted for Offset.";
                oMessageManager.addMessages(new Message({
                    type: MessageType.Error,
                    message: errorMessage
                }));
                MessageBox.error(errorMessage, {
                    styleClass: this.contentDensityClass
                });
                return false;
            }
            //Validation passed
            return true;
        },

        handleRerouteInvoice: function () {
            const oFiles = this.uploadCollection.getItems();
            if (oFiles.length === 0 && this.appState.invDoc.header.invType !== "PI") {
                const oMessageManager = this.oMessageManager;
                oMessageManager.removeAllMessages();
                const errorMessage = "Specify Attachment";
                oMessageManager.addMessages(new Message({
                    type: MessageType.Error,
                    message: errorMessage
                }));
                MessageBox.error(errorMessage, {
                    styleClass: this.contentDensityClass
                });
                return false;
            }
            sap.ui.require([
                "sg/gov/jtc/JTC-InvoiceApp/controller/RerouteDialog"
            ], function (RerouteDialog) {
                if (!this._rerouteDialog) {
                    this._rerouteDialog = new RerouteDialog(this.getView());
                }
                const sPurchasingGroup = this.appState.invDoc.header.purchGrp;
                const sStatus = this.appState.invDoc.header.status;
                // Bandana 11.06.2021
                if (this.appState.userIsFvo === true && this.appState.invDoc.header.invType !== "PI" && this.appState
                    .invDoc.header.purchGrp !== "UTY") {
                    var oDesc = this.appState.userStore.fullnameOf(this.appState.invDoc.header.requestor);
                    this.appState.invDoc.remarks =
                        "<Officer Name> please check the Payment Request details against the invoice. For your info, invoices outstanding for > 14 days from invoice date as at end of Friday will be escalated to Directors or above. Attached invoice is received from <Officer Name> on <Date>.";
                } else {
                    this.appState.invDoc.remarks = "";
                }
                // Bandana 11.06.2021
                const sRemarks = this.appState.invDoc.remarks;
                const sinvCat = this.appState.invDoc.header.invCategory;
                const sVerifyingOfficer = this.appState.invDoc.header.verifyOfcr;
                const sApprovingAuthority = this.appState.invDoc.header.approveAuth;

                this._rerouteDialog.open(sPurchasingGroup, sStatus, sRemarks, sVerifyingOfficer,
                    sApprovingAuthority, sinvCat)
                    .then(this.afterReroute.bind(this));
            }.bind(this));
        },

        afterReroute: function (bRerouted) {            
            if (bRerouted) {
                const sInvReference = this.appState.invDoc.header.invRefnum;
                // Upload attachments
                const oFiles = this.uploadCollection.getItems();
                if (oFiles.length !== 0) {
                    this.onStartUpload();
                }
                MessageBox.information(`Invoice ${sInvReference} is re-routed.`, {
                    onClose: this.handleExit.bind(this),
                    styleClass: this.contentDensityClass
                });
            }
        },

        handleCancelInvoice: function (oEvent) {
            MessageBox.confirm("Are you sure you want to cancel?", {
                title: "Cancel Invoice",
                actions: ["Yes", "No"],
                onClose: this.afterCancelInvoiceConfirmation.bind(this),
                styleClass: this.contentDensityClass
            });
        },

        afterCancelInvoiceConfirmation: function (sResponse) {
            if (sResponse === "Yes") {
                this.appState.cancelInvoice({})
                    .then(oAction => {
                        this.extractAndDisplayActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.displayMessageAndExit("Cancel Invoice", oAction);
                        }
                    }).catch(this.popupSystemError.bind(this));
            }
        },

        handleRequestCancel: function () {
            sap.ui.require([
                "sg/gov/jtc/JTC-InvoiceApp/controller/RequestCancellation"
            ], function (RequestCancellation) {
                if (!this._requestCancellationDialog) {
                    this._requestCancellationDialog = new RequestCancellation(this.getView());
                }
                const sStatus = this.appState.invDoc.header.status;
                const sVerifyingOfficer = this.appState.invDoc.header.verifyOfcr;
                const sRemarks = this.appState.invDoc.remarks;
                this._requestCancellationDialog.open(sStatus, sVerifyingOfficer, sRemarks)
                    .then(this.afterRequestCancellation.bind(this));
            }.bind(this));
        },

        afterRequestCancellation: function (bCancellationRequested) {
            if (bCancellationRequested) {
                // Upload attachments //Bandana 0106
                const oFiles = this.uploadCollection.getItems();
                if (oFiles.length !== 0) {
                    this.onStartUpload();
                }
                // Upload attachments //Bandana 0106
                const sInvReference = this.appState.invDoc.header.invRefnum;
                MessageBox.information(`Invoice ${sInvReference} is submitted for cancellation.`, {
                    onClose: this.handleExit.bind(this),
                    styleClass: this.contentDensityClass
                });
            }
        },

        // Delete

        handleDeleteInvoice: function (oEvent) {
            MessageBox.confirm("Are you sure you want to delete?", {
                title: "Delete Invoice",
                actions: ["Yes", "No"],
                onClose: this.afterDeleteInvoiceConfirmation.bind(this),
                styleClass: this.contentDensityClass
            });
        },

        afterDeleteInvoiceConfirmation: function (sResponse) {
            if (sResponse === "Yes") {
                this.appState.deleteInvoice({})
                    .then(oAction => {
                        this.extractAndDisplayActionResponse(oAction);
                        if (oAction.responseCode === "OK") {
                            this.displayMessageAndExit("Delete Invoice", oAction);
                        }
                    }).catch(this.popupSystemError.bind(this));
            }
        },

        // Exit
        handleExit: function () {
            //Update the landing page search result list if current invoice being edited is found there
            const invToBeUpdated = _.find(this.appState.invoiceStore.invoices, {
                InvoiceID: this.appState.invDoc.header.invId
            });
            if (invToBeUpdated) {
                this.invMaintainService.retrieveUpdatedValues(this.appState.invDoc.header.invId)
                    .then(updatedValues => {
                        invToBeUpdated.Status = updatedValues.Status;
                        invToBeUpdated.RequestorID = updatedValues.RequestorID;
                        invToBeUpdated.InvoiceApprovingOfficer = updatedValues.InvoiceApprovingOfficer;
                    })
                    .finally(() => {
                        this.doActualExit();
                    });
            } else {
                this.doActualExit();
            }
        },

        handleSaveInvoiceActual: function () {
            this.appState.saveInvoice()
                .then(oAction => {
                    this.extractAndDisplayActionResponse(oAction);
                    if (oAction.responseCode === "OK") {
                        const invNew = this.getActionField(oAction.responseData, "GV_INVOICE_NEW");
                        const invDateNew = this.getActionField(oAction.responseData, "ZPR_INVOICE-INV_REFDATE");
                        this.appState.invDoc.header.invId = invNew;
                        this.appState.invDoc.header.invRefdate = invDateNew;
                        // if (this.btnCanceldisable === "X") {
                        //     this.getView().byId("btnCancel").setVisible(false);
                        // } else {
                        if (this.appState.invDoc.header.purchGrp !== "UTY") {
                            this.getView().byId("btnCancel").setVisible(true);
                        } else {
                            this.getView().byId("btnCancel").setVisible(false);
                        }
                        // }
                        this.appState.invDoc.header.payreqNum = invNew;
                        if (this.appState.invDoc.header.invType === "PI") {
                            this.appState.invDoc.header.invRefnum = invNew;
                        }
                        const oFiles = this.uploadCollection.getItems();
                        if (oFiles.length !== 0) {
                            // Upload attachments
                            this.onStartUpload()
                                .then(bUploadTriggered => {
                                    MessageBox.information(oAction.responseMessage, {
                                        onClose: null,
                                        styleClass: this.contentDensityClass
                                    });

                                    // Retrieve updated attachment list from server
                                    this.appState.refreshAttachmentList();
                                });
                        } else {
                            MessageBox.information(oAction.responseMessage, {
                                onClose: null,
                                styleClass: this.contentDensityClass
                            });
                        }
                    }
                })
                .catch(this.popupSystemError.bind(this));
        },

        handleSubmitInvoiceActual: function (mParameters) {
            if (_.isEmpty(mParameters)) {
                //Prompt the user whether to continue submit or not (just like in ECC)
                new Promise((resolve) => {
                    MessageBox.confirm("Submit?", {
                        actions: ["Continue", "Exit"],
                        onClose: resolve,
                        styleClass: this.contentDensityClass
                    });
                }).then(sAnswer => {
                    if (sAnswer === "Continue") {
                        if (this.submitFrontendValidation()) {
                            //swami 10.08.2020
                            if (this.appState.invDoc.linkPo.po.length > 0) {
                                if (this.appState.invDoc.header.invType === "PI") {
                                    var today = new Date();
                                    var dd = today.getDate();
                                    var mm = today.getMonth() + 1; //January is 0!
                                    var yyyy = today.getFullYear();
                                    if (dd < 10) {
                                        dd = '0' + dd;
                                    }
                                    if (mm < 10) {
                                        mm = '0' + mm;
                                    }
                                    var todayDate = yyyy + '-' + mm + '-' + dd;
                                    this.appState.invDoc.header.invRefdate = todayDate;
                                }
                                if (this.appState.invDoc.header.invRefdate < this.appState.invDoc.linkPo
                                    .po[0].bedat) {
                                    this.handleSubmitInvoiceLatePO(mParameters);
                                } else {
                                    this.doActualSubmit(mParameters);
                                }
                            } else {
                                this.doActualSubmit(mParameters);
                            }

                        }
                    }
                });
            }
        },
        handleSubmitInvoiceLatePO: function (mParameters) {
            if (!this.oSubmitDialog) {
                this.oSubmitDialog = new Dialog({
                    type: DialogType.Standard,
                    title: "Confirmation",
                    content: [
                        new HorizontalLayout({
                            content: [
                                new VerticalLayout({
                                    width: "450px",
                                    content: [
                                        new Text({
                                            text: "Invoice Date: " + this.appState
                                                .invDoc
                                                .header.invRefdateRx
                                        }),
                                        new Text({
                                            text: "POWO Date: " + this.appState
                                                .invDoc.linkPo
                                                .po[0].poDateRx
                                        }),
                                        new Text({
                                            text: "Please indicate the reason that PO/WO is raised after invoice is issued."
                                        }),
                                        new Text({
                                            text: " "
                                        }),
                                        new Text({
                                            text: "Remarks*"

                                        }),
                                        new Text({
                                            text: "(max. 120 characters)"
                                        })
                                    ]
                                })
                            ]
                        }),

                        new TextArea("submissionNote", {
                            width: "100%",
                            value: this.appState.invDoc.header.poReason,
                            placeholder: "Add note (required)",
                            liveChange: function (oEvent) {
                                var sText = oEvent.getParameter("value");
                                this.oSubmitDialog.getBeginButton().setEnabled(sText.length >
                                    0);
                            }.bind(this)
                        })
                    ],
                    beginButton: new Button({
                        type: ButtonType.Emphasized,
                        text: "Submit",
                        enabled: false,
                        press: function () {
                            var sText = Core.byId("submissionNote").getValue();
                            //MessageToast.show("Note is: " + sText);
                            this.appState.invDoc.header.poReason = sText;
                            this.doActualSubmit(mParameters);

                            this.oSubmitDialog.close();
                        }.bind(this)
                    }),
                    endButton: new Button({
                        text: "Cancel",
                        press: function () {
                            this.oSubmitDialog.close();
                        }.bind(this)
                    })
                });
            }

            this.oSubmitDialog.getBeginButton().setEnabled(this.appState.invDoc.header.poReason.length > 0);
            this.oSubmitDialog.open();
        },
        submitFrontendValidation: function () {
            /* to be uncommented when release expe type changes by swami 15.10.2020 */
            const oMessageManager = this.oMessageManager;
            oMessageManager.removeAllMessages();
            // Expense type cannot be blank
            //if (!this.appState.invDoc.header.expenseType) { //Swami 06.07.2020
            // if (!this.appState.invDoc.header.expenseType || !this.appState.invDoc.header.subexpenseType) {
            //     //const errorMessage = "Select a valid expense type.";
            //     const errorMessage = "Select a valid expense type and subexpenseType.";
            //     oMessageManager.addMessages(new Message({
            //         type: MessageType.Error,
            //         message: errorMessage
            //     }));
            //     MessageBox.error(errorMessage, {
            //         styleClass: this.contentDensityClass
            //     });
            //     return false;
            // }
            // Expense type must be from one of the valid values for the document
            //const indexFind = _.findIndex(this.appState.aux.expenseTypesForDocument, (e) => { 
            // const indexFind = _.findIndex(this.appState.aux.expTypesForDocument, (e) => { //Swami 06.05.2020 Expense Type
            //     //const sKey = this.appState.invDoc.header.expenseType + "@" + this.appState.invDoc.header.subexpenseType;
            //     const sKey = this.appState.invDoc.header.expenseType; //Swami 06.05.2020 Expense Type
            //     return sKey === e.key;
            // });
            // if (indexFind < 0) {
            //     const errorMessage = "Selected expense type is not allowed for this invoice.";
            //     oMessageManager.addMessages(new Message({
            //         type: MessageType.Error,
            //         message: errorMessage
            //     }));
            //     MessageBox.error(errorMessage, {
            //         styleClass: this.contentDensityClass
            //     });
            //     return false;
            // }
            //*/
            return true;
        },

        doActualSubmit: function (mParameters) {
            debugger
            this.onOpenDialogBusy(mParameters);

            /* 
            this.appState.submitInvoice(mParameters)
                .then(oAction => {
                    if (oAction.responseCode === "OK") {
                        if (oAction.responseMessage === "POPUP=MULTIPLE ASSIGNEES") {
                            new Promise((resolve) => {
                                MessageBox.confirm(
                                    "The payment has multiple assignees for different contracts.", {
                                    title: "Choose Action",
                                    actions: ["Continue", "Exit"],
                                    onClose: resolve,
                                    styleClass: this.contentDensityClass
                                });
                            }).then(sAnswer => {
                                if (sAnswer === "Continue") {
                                    this.doActualSubmit(_.assign(mParameters, {
                                        multipleAssigneesOk: true
                                    }));
                                }
                            });
                            return null;
                        }

                        if (oAction.responseMessage === "POPUP=FUTURE_REMARKS") {
                            const dPowoDate = this.getActionField(oAction.responseData, "GV_PO_DATE");
                            const aRemarks = this.getActionField(oAction.responseData, "GT_TABLE_LINE3");
                            const sRemark = aRemarks.reduce(function (remark, oRemark) {
                                return remark + (oRemark.line || "");
                            }, "");
                            return this._getFutureRemarks(this.appState.invDoc.header.invRefdate, dPowoDate,
                                sRemark)
                                .then(sFuturePoRemarks => {
                                    if (sFuturePoRemarks) {
                                        this.doActualSubmit(_.assign(mParameters, {
                                            futurePoRemark: sFuturePoRemarks,
                                            userConfirmed: true
                                        }));
                                    }
                                });
                        }

                        if (oAction.responseMessage === "POPUP=EXPIRED_CONTRACT") {
                            new Promise((resolve) => {
                                MessageBox.confirm(
                                    "Please ensure necessary approval is obtained and supporting document is uploaded before clicking ' Continue ' to submit the payment. Otherwise the payment should not be submitted, please click ' Exit '.", {
                                    title: "Choose Action",
                                    actions: ["Continue", "Exit"],
                                    onClose: resolve,
                                    styleClass: this.contentDensityClass
                                });
                            }).then(sAnswer => {
                                if (sAnswer === "Continue") {
                                    this.doActualSubmit(_.assign(mParameters, {
                                        ExpiredContractOk: true
                                    }));
                                }
                            });
                            return null;
                        }

                    }
                    this.extractAndDisplayActionResponse(oAction);
                    if (oAction.responseCode === "OK") {
                        const oFiles = this.uploadCollection.getItems();
                        if (oFiles.length !== 0) {
                            // Upload attachments
                            this.onStartUpload()
                                .then(bUploadTriggered => {
                                    MessageBox.information(oAction.responseMessage, {
                                        onClose: this.handleExit.bind(this),
                                        styleClass: this.contentDensityClass
                                    });
                                    // Retrieve updated attachment list from server
                                    this.appState.refreshAttachmentList();
                                });
                        } else {
                            MessageBox.information(oAction.responseMessage, {
                                onClose: this.handleExit.bind(this),
                                styleClass: this.contentDensityClass
                            });
                        }
                    }
                })
                .catch(this.popupSystemError.bind(this));
            */

            //}    
        },

        //{PR:ITS-124627:Submit WF issue-busy indicator 
        onOpenDialogBusy: function (mParameters) {
            debugger
			// load BusyDialog fragment asynchronously
			if (!this._pBusyDialog) {
				this._pBusyDialog = Fragment.load({
					name: "sg.gov.jtc.JTC-InvoiceApp.view.BusyDialog",
					controller: this
				}).then(function (oBusyDialog) {
					this.getView().addDependent(oBusyDialog);
					syncStyleClass("sapUiSizeCompact", this.getView(), oBusyDialog);
                    debugger
					return oBusyDialog;
				}.bind(this));
			}

			this._pBusyDialog.then(function(oBusyDialog) {
                debugger    
				oBusyDialog.open();
				this.serverRequest(mParameters);
			}.bind(this));
		},
		serverRequest: function (mParameters) {
            debugger		
            this.appState.submitInvoice(mParameters)
                .then(oAction => {
                    if (oAction.responseCode === "OK") {
                        if (oAction.responseMessage === "POPUP=MULTIPLE ASSIGNEES") {
                            new Promise((resolve) => {
                                MessageBox.confirm(
                                    "The payment has multiple assignees for different contracts.", {
                                    title: "Choose Action",
                                    actions: ["Continue", "Exit"],
                                    onClose: resolve,
                                    styleClass: this.contentDensityClass
                                });
                            }).then(sAnswer => {
                                if (sAnswer === "Continue") {
                                    this.doActualSubmit(_.assign(mParameters, {
                                        multipleAssigneesOk: true
                                    }));
                                }
                            });
                            return null;
                        }

                        if (oAction.responseMessage === "POPUP=FUTURE_REMARKS") {
                            const dPowoDate = this.getActionField(oAction.responseData, "GV_PO_DATE");
                            const aRemarks = this.getActionField(oAction.responseData, "GT_TABLE_LINE3");
                            const sRemark = aRemarks.reduce(function (remark, oRemark) {
                                return remark + (oRemark.line || "");
                            }, "");
                            return this._getFutureRemarks(this.appState.invDoc.header.invRefdate, dPowoDate,
                                sRemark)
                                .then(sFuturePoRemarks => {
                                    if (sFuturePoRemarks) {
                                        this.doActualSubmit(_.assign(mParameters, {
                                            futurePoRemark: sFuturePoRemarks,
                                            userConfirmed: true
                                        }));
                                    }
                                });
                        }

                        if (oAction.responseMessage === "POPUP=EXPIRED_CONTRACT") {
                            new Promise((resolve) => {
                                MessageBox.confirm(
                                    "Please ensure necessary approval is obtained and supporting document is uploaded before clicking ' Continue ' to submit the payment. Otherwise the payment should not be submitted, please click ' Exit '.", {
                                    title: "Choose Action",
                                    actions: ["Continue", "Exit"],
                                    onClose: resolve,
                                    styleClass: this.contentDensityClass
                                });
                            }).then(sAnswer => {
                                if (sAnswer === "Continue") {
                                    this.doActualSubmit(_.assign(mParameters, {
                                        ExpiredContractOk: true
                                    }));
                                }
                            });
                            return null;
                        }

                    }

                    this.extractAndDisplayActionResponse(oAction);

                    //{PR:ITS-124627:Submit WF issue-busy indicator
                    this._pBusyDialog.then(function(oBusyDialog) {
                        debugger
                        oBusyDialog.close();                
                    }.bind(this));
                    //}PR:ITS-124627
                                        
                    if (oAction.responseCode === "OK") {
                        const oFiles = this.uploadCollection.getItems();
                        if (oFiles.length !== 0) {
                            // Upload attachments
                            this.onStartUpload()
                                .then(bUploadTriggered => {
                                    MessageBox.information(oAction.responseMessage, {
                                        onClose: this.handleExit.bind(this),
                                        styleClass: this.contentDensityClass
                                    });
                                    // Retrieve updated attachment list from server
                                    this.appState.refreshAttachmentList();
                                });
                        } else {
                            MessageBox.information(oAction.responseMessage, {
                                onClose: this.handleExit.bind(this),
                                styleClass: this.contentDensityClass
                            });
                        }
                    }
                })
                .catch(this.popupSystemError.bind(this));            
                
		},
        //}PR:ITS-124627:Submit WF issue-busy indicator 


        doActualExit: function () {
            var oHistory = History.getInstance();
            var sPreviousHash = oHistory.getPreviousHash();
            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.oRouter.navTo("master", {}, true);
            }
        },
        handleChangeVerifyingOfficer: function (oEvent) {
            this.appState.view.voListIsUpdating = true;
            const sVerifyingOfficer = oEvent.getSource().getSelectedKey();

            //{Swami 31.03.2021 Covering officer change
            this.appState.addVOSEL(sVerifyingOfficer)
                .then(oAction => {
                    this.appState.view.voListIsUpdating = false;
                    const aMessage = this.getActionField(oAction.responseData,
                        "GT_MESSAGE") || [];
                    if (aMessage.length > 0) {
                        const oMessage = aMessage[0].message;
                        this.appState.view.coveringOfficerTitle = oMessage;
                        /*    MessageBox.warning(aMessage[0].message, {
                                styleClass: this.contentDensityClass
                            });*/
                        this.handleAddCoveringOfficer("VO");
                    }
                });
            //}Swami 31.03.2021 Covering officer change    

            const sApprovingAuthority = this._oLocalModel.getProperty("/ApprovingAuthority");
            if (sVerifyingOfficer === sApprovingAuthority) {
                this._oLocalModel.setProperty("/ApprovingAuthority", "");
            }

            const oApprovingAuthoritiesAll = this._oHelpModel.getProperty("/ApprovingAuthoritiesAll");
            const oNewApprovingAuthorities = _.filter(oApprovingAuthoritiesAll, _.negate(_.matchesProperty(
                "AAUserID",
                sVerifyingOfficer)));
            this._oHelpModel.setProperty("/ApprovingAuthorities", oNewApprovingAuthorities);
        },

        handleChangeApprovingAuthority: function (oEvent) {
            this.appState.view.aaListIsUpdating = true;
            this.getView().byId("selApprovingAuthorities").setValueState(sap.ui.core.ValueState.None); //swami 02.08.2020
            const sApprovingAuthority = oEvent.getSource().getSelectedKey();

            //{Swami 31.03.2021 Covering officer change    
            this.appState.addAASEL(sApprovingAuthority)
                .then(oAction => {
                    this.appState.view.aaListIsUpdating = false;
                    const aMessage = this.getActionField(oAction.responseData,
                        "GT_MESSAGE") || [];

                    if (aMessage.length > 0) {
                        this.appState.view.coveringOfficerTitle = aMessage[0].message;
                        this.handleAddCoveringOfficer("AA");
                    }
                });
            //}Swami 31.03.2021 Covering officer change    

            const oVerifyingOfficersAll = this._oHelpModel.getProperty("/VerifyingOfficersAll");
            const oNewVerifyingOfficers = _.filter(oVerifyingOfficersAll, _.negate(_.matchesProperty("VOUserID",
                sApprovingAuthority)));
            this._oHelpModel.setProperty("/VerifyingOfficers", oNewVerifyingOfficers);
        },

        handleAddCoveringOfficer: function (oCover) {
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/CoveringOfficerSearch"], function (
                CoveringOfficerSearch) {

                if (!this.coveringOfficerSearch) {
                    this.coveringOfficerSearch = new CoveringOfficerSearch();
                }
                this.coveringOfficerSearch.open(this.getView()).then(oCoveringOfficer => {
                    const sCoveringOfficer = _.get(oCoveringOfficer, "covOffId", "");
                    if (!sCoveringOfficer) {
                        return;
                    }
                    if (oCover === "VO") {
                        this.getView().byId("selVerifyingOfficer").setSelectedKey(
                            sCoveringOfficer);
                    } else {
                        this.getView().byId("selApprovingAuthorities").setSelectedKey(
                            sCoveringOfficer);
                    }

                });
            }.bind(this));
        },

        doActualOffset: function () {
            this.appState.offsetInvoice()
                .then(oAction => {
                    this.extractAndDisplayActionResponse(oAction);
                    if (oAction.responseCode === "OK") {
                        const oFiles = this.uploadCollection.getItems();
                        if (oFiles.length !== 0) {
                            // Upload attachments
                            this.onStartUpload()
                                .then(bUploadTriggered => {
                                    MessageBox.information(oAction.responseMessage, {
                                        onClose: this.handleExit.bind(this), //null, Swami 06.10.2020
                                        styleClass: this.contentDensityClass
                                    });
                                    // Retrieve updated attachment list from server
                                    this.appState.refreshAttachmentList();
                                });
                        } else {
                            MessageBox.information(oAction.responseMessage, {
                                onClose: this.handleExit.bind(this),
                                styleClass: this.contentDensityClass
                            });
                        }
                    }
                })
                .catch(this.popupSystemError.bind(this));
        },
        handlePrintInvoice: function (oEvent) {

            if (this.appState.invDoc.header.invCategory === "BCI" || this.appState.invDoc.header.invCategory ===
                "PAYR") // MOD006 
            {
                this.handlePrintInvoiceBCI();

            } else {

                const oView = this.getView();
                const sButtonIdInternal = "btn-print-internal";
                const sButtonIdExternal = "btn-print-external";
                const sButtonIdItemDetail = "btn-print-item";
                const sFragmentName = "jtc.print.inv.fragment";
                if (!this._printSheet) {
                    const oPrintController = {
                        handlePrintFormat: function (oEvent) {
                            const whichButton = oEvent.getSource().getId();
                            let sFormat = "";
                            switch (whichButton) {
                                case this.getView().createId(sButtonIdInternal):
                                    sFormat = "I";
                                    break;
                                case this.getView().createId(sButtonIdExternal):
                                    sFormat = "E";
                                    break;
                                default:
                                    sFormat = "D";
                                    break;
                            }
                            const sInvoiceID = this.appState.invDoc.header.invId;
                            const sLinkTo = this.appState.invDoc.header.linkInvoice; // _oLocalModel.getProperty("/LinkInvoiceTo");
                            const sCATaxCode = this.appState.aux.customerAccountingTaxCode || "Dummy"; //this._viewModel.getProperty("/CustomerAccountingTaxCode") || "Dummy";
                            let nGstAmount = 0;

                            if (sLinkTo === "NA" || sLinkTo === "AOR") {
                                const aToInvoiceLinkNA = this.appState.invDoc.linkNa; //this._oLocalModel.getProperty("/ToInvoiceLinkNA");
                                const aCustomerAccounting = _.filter(aToInvoiceLinkNA, _.matchesProperty(
                                    "taxCode",
                                    sCATaxCode));
                                if (aCustomerAccounting.length > 0) {
                                    nGstAmount = _.sumBy(aCustomerAccounting, "preGstAmt");
                                }
                            }
                            if (sInvoiceID) {
                                const sUrl =
                                    `/sap/opu/odata/sap/ZMMP_INV_MAINTAIN_SRV/InvoicePDFSet(InvoiceID='${sInvoiceID}')/$value` +
                                    `?$filter=Format eq '${sFormat}' and GstAmount eq ${nGstAmount}`;
                                // const sIframeUrl = `pdfjs/web/viewer.html?file=${sUrl}`;
                                // this._viewModel.setProperty("/PdfViewer", `<iframe width="100%" height="500px" src="${sIframeUrl}"></iframe>`);
                                if (!this._pdfViewer) {
                                    this._pdfViewer = new sap.m.PDFViewer({
                                        errorPlaceholderMessage: "PDF not loaded",
                                        title: "Print Invoice"
                                    });
                                    this.getView().addDependent(this._pdfViewer);
                                }
                                //todo: data/blob uri not supported by IE11
                                const oDevice = this.getOwnerComponent().getModel("device");
                                this._pdfViewer.setSource(sUrl);
                                const bInternetExplorer = oDevice.getProperty("/browser/msie") || false;
                                if (bInternetExplorer) {
                                    // window.open(sUrl, "_blank");
                                    this._pdfViewer.downloadPDF();
                                } else {
                                    this._pdfViewer.open();
                                }

                            }
                        }.bind(this)
                    };
                    sap.ui.jsfragment(sFragmentName, {
                        createContent: function (oController) {

                            const printSel = new sap.m.ActionSheet(oView.createId("print-select"), {
                                title: "Select format",
                                showCancelButton: true,
                                placement: "Bottom",
                                buttons: [
                                    new sap.m.Button({
                                        id: oView.createId(sButtonIdInternal),
                                        text: "Internal Format",
                                        press: oController.handlePrintFormat
                                    }),
                                    new sap.m.Button({
                                        id: oView.createId(sButtonIdExternal),
                                        text: "External Format",
                                        press: oController.handlePrintFormat
                                    }),
                                    new sap.m.Button({
                                        id: oView.createId(sButtonIdItemDetail),
                                        text: "Item Detail",
                                        press: oController.handlePrintFormat
                                    })
                                ]
                            });
                            return printSel;
                        }
                    });

                    this._printSheet = sap.ui.jsfragment(oView.createId("jtc-print-inv"), sFragmentName,
                        oPrintController);
                    oView.addDependent(this._printSheet);
                }
                this._printSheet.openBy(oEvent.getSource());
            }
        },

        handlePrintInvoiceBCI: function (oEvent) {

            let sFormat = "B";
            const sInvoiceID = this.appState.invDoc.header.invId;
            const sLinkTo = this.appState.invDoc.header.linkInvoice; // _oLocalModel.getProperty("/LinkInvoiceTo");
            const sCATaxCode = this.appState.aux.customerAccountingTaxCode || "Dummy"; //this._viewModel.getProperty("/CustomerAccountingTaxCode") || "Dummy";
            let nGstAmount = 0;

            if (sLinkTo === "NA") {
                const aToInvoiceLinkNA = this.appState.invDoc.linkNa; //this._oLocalModel.getProperty("/ToInvoiceLinkNA");
                const aCustomerAccounting = _.filter(aToInvoiceLinkNA, _.matchesProperty("taxCode",
                    sCATaxCode));
                if (aCustomerAccounting.length > 0) {
                    nGstAmount = _.sumBy(aCustomerAccounting, "preGstAmt");
                }
            }
            if (sInvoiceID) {
                const sUrl =
                    `/sap/opu/odata/sap/ZMMP_INV_MAINTAIN_SRV/InvoicePDFSet(InvoiceID='${sInvoiceID}')/$value` +
                    `?$filter=Format eq '${sFormat}' and GstAmount eq ${nGstAmount}`;
                if (!this._pdfViewer) {
                    this._pdfViewer = new sap.m.PDFViewer({
                        errorPlaceholderMessage: "PDF not loaded",
                        title: "Print Invoice"
                    });
                    this.getView().addDependent(this._pdfViewer);
                }
                //todo: data/blob uri not supported by IE11
                const oDevice = this.getOwnerComponent().getModel("device");
                this._pdfViewer.setSource(sUrl);
                const bInternetExplorer = oDevice.getProperty("/browser/msie") || false;
                if (bInternetExplorer) {
                    // window.open(sUrl, "_blank");
                    this._pdfViewer.downloadPDF();
                } else {
                    this._pdfViewer.open();
                }
            }

        },

        handleRelatedDocuments: function (oEvent) {
            // this.handleNotYetImplemented(oEvent);
            sap.ui.require([
                "sg/gov/jtc/JTC-InvoiceApp/controller/RelatedDocumentsDialog"
            ], function (RelatedDocumentsDialog) {
                if (!this.relatedDocumentsDialog) {
                    this.relatedDocumentsDialog = new RelatedDocumentsDialog(this.getView());
                }
                this.relatedDocumentsDialog.open({
                    relatedDocuments: this.appState.invDoc.relatedDocuments
                });
            }.bind(this));
        },

        onMoreInfoPress: function (oEvent) {
            // Create Popover locally
            this._oPopoverDetails = sap.ui.xmlfragment("sg.gov.jtc.JTC-InvoiceApp.view.MoreInfoDialogPAYR",
                this);
            this.getView().addDependent(this._oPopoverDetails);
            var oDesc = this.appState.userStore.fullnameOf(this.appState.invDoc.header.requestor);
            var oTemp = this.getView().getModel("Temp");
            oTemp.setProperty("/requestorname", oDesc);
            this._oPopoverDetails.openBy(oEvent.getSource());

        },

        onChangeUtilityNo: function (utilityNo) {
            this.appState.loadAORUTY(utilityNo)
                .then(oAction => {
                    // var oAORModel = this.getModel("AORUTY");
                    // oAORModel.setData(oAction);
                    // this.test = oAction;
                });
        },

        handleMultiplePayees: function () {
            // this.handleNotYetImplemented(oEvent);
            sap.ui.require([
                "sg/gov/jtc/JTC-InvoiceApp/controller/Payee"
            ], function (Payee) {
                if (!this.Payee) {
                    this.Payee = new Payee(this.getView());
                }
                this.Payee.open()
                    .then(this.updateMultiplePayees.bind(this));
            }.bind(this));
        },

        updateMultiplePayees: function () {
            //Do nothing, logic moved to Payee.js
        },

        handleContWarn: function (oEvent) {
            //Prompt the user whether to continue submit or not (just like in ECC)
            var aContWarn = this.appState.invDoc.contWarn;
            if (aContWarn.length > 1) {
                var warnMessage = "";
                for (var i = 0; i < aContWarn.length; i++) {
                    warnMessage = warnMessage + aContWarn[i].message;
                }
                new Promise((resolve) => {
                    MessageBox.warning(warnMessage, {
                        title: "Do you want to continue?",
                        actions: ["Continue", "Exit"],
                        onClose: resolve,
                        styleClass: this.contentDensityClass
                    });
                }).then(sAnswer => {
                    if (sAnswer === "Continue") {
                        if (this.submitFrontendValidation()) {
                            if (oEvent === "SUBMIT") {
                                this.handleSaveInvoice(oEvent);
                            } else {
                                this.handleCAYEWarningBefParkPost(oEvent);
                            }
                        }
                    }
                });
            } else {
                if (oEvent === "SUBMIT") {
                    this.handleSaveInvoice(oEvent);
                } else {
                    this.handleCAYEWarningBefParkPost(oEvent);
                }
            }
        },
        handleCAYEWarningBefParkPost: function (oEvent) {
            var aMulPayee = this.appState.invDoc.multiplePayees;
            if (aMulPayee.length > 1 && this.appState.invDoc.header.caye === "Y") {
                var warnFlag = "N";
                for (var i = 0; i < aMulPayee.length; i++) {
                    if (aMulPayee[i].lifnr === "0000100722" && aMulPayee[i].postGstAmt === 0) {
                        warnFlag = "Y";
                        break;
                    }
                }
                if (warnFlag === "Y") {
                    MessageBox.confirm(
                        "This invoice is on Contribute-As-You-Earn (CAYE) scheme.If Medisave contribution is required,please select CPF Vendor 100722 as a payee and indicate amount in the multiple payee table.", {
                        title: "Message Log",
                        actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                        onClose: function (oAction) {
                            if (oAction === "YES") {
                                if (oEvent === "POST") {
                                    this.handlePost();
                                } else {
                                    this.handlePark();
                                }
                            }
                        }.bind(this)
                    });
                } else {
                    if (oEvent === "POST") {
                        this.handlePost();
                    } else {
                        this.handlePark();
                    }
                }
            } else {
                if (oEvent === "POST") {
                    this.handlePost();
                } else {
                    this.handlePark();
                }
            }
        },

        handlePark: function () {
            this.doParkingValidation();
        },

        doParkingValidation: function () {
            this.appState.parkInvoiceValidateUTY({})
                .then(oAction => {
                    this.extractAndDisplayActionResponse(oAction);
                    if (oAction.responseCode === "OK") {
                        const aInvoiceApprovingOfficers = this.getActionField(oAction.responseData,
                            "GT_FIO_LISTBOX");
                        const sInvoiceApprovingOfficer = this.appState.invDoc.header.iao;
                        // Display dialog box
                        sap.ui.require([
                            "sg/gov/jtc/JTC-InvoiceApp/controller/Park"
                        ], function (Park) {
                            if (!this.parkDialog) {
                                this.parkDialog = new Park(this.getView());
                            }
                            this.parkDialog.open({
                                aInvoiceApprovingOfficers: aInvoiceApprovingOfficers,
                                invoiceApprovingOfficer: sInvoiceApprovingOfficer
                            }).then(this.afterParkDialog.bind(this));
                        }.bind(this));
                    }
                }).catch(this.popupSystemError.bind(this));
        },

        afterParkDialog: function (mParameters) {
            if (mParameters.bPark) {
                this.appState.invDoc.remarks = mParameters.remarks;
                this.appState.invDoc.header.iao = mParameters.invoiceApprovingOfficer;
                this.doActualParking()
                    .then(oAction => {
                        if (oAction.responseCode === "OK") {
                            const invNew = this.getActionField(oAction.responseData, "GV_INVOICE_NEW");
                            this.appState.invDoc.header.invId = invNew;
                            const oFiles = this.uploadCollection.getItems();
                            if (oFiles.length !== 0) {
                                this.onStartUpload();
                            }
                            this.displayMessageAndExit("Park", oAction);
                        } else {
                            this.extractAndDisplayActionResponse(oAction);
                        }
                        return null;
                    })
                    .catch(this.popupSystemError.bind(this))
                    .finally(() => this.appState.view.createViewBusy = false);
            }
        },

        doActualParking: function () {
            return this.appState.parkInvoiceUTY({});
        },

        handleinvoiceReferencechange: function () {
            if (this.appState.invDoc.header.invoiceReference === "" && this.appState.invDoc.header.invCategory ===
                "PAYR") {
                this.appState.hideUnhideCNButtons(this.appState.invDoc.header.invType, "DELETE");
                if (this.appState.userIsFvo === true) {
                    if (this.appState.invDoc.header.invType === "PI" && this.appState.invDoc.header.purchGrp !==
                        "UTY") {
                        this.getView().byId("btnSubmit").setVisible(true);
                    } else if (this.appState.invDoc.header.invId !== "") {
                        this.getView().byId("btnSubmit").setVisible(false);
                        this.getView().byId("btnCancel").setVisible(true);
                        if (this.appState.checkwf === "") {
                            this.getView().byId("btnRequestCancel").setVisible(false);
                        }
                    } else {
                        this.getView().byId("btnSubmit").setVisible(false);
                        if (this.appState.checkwf === "") {
                            this.getView().byId("btnRequestCancel").setVisible(false);
                        }
                        this.getView().byId("btnCancel").setVisible(false);
                    }
                }
                // this.getView().byId("btnReroute").setVisible(true);
                // this.getView().byId("btnSave").setVisible(true);
                // this.getView().byId("btnRequestCancel").setVisible(false);
                // this.getView().byId("btnSubmit").setVisible(false);
            }
        },

        displayMessageAndExit: function (sTitle, oAction) {

            if (sTitle !== "Email") {
                const aGtMessage = this.getActionField(oAction.responseData, "GT_MESSAGE");
                console.log("GT_MESSAGE: ", aGtMessage);
                let sMessage = this.getActionField(oAction.responseData, "GV_FIO_RETURN_INFO_MSG") || oAction.responseMessage;
                if (!sMessage) {
                    console.warn("Unable to find success/info message to display in dialog. Exiting anyway.");
                    this.handleExit();
                    return;
                }
                if (sMessage) {
                    MessageBox.information(sMessage, {
                        title: sTitle,
                        onClose: this.handleExit.bind(this),
                        styleClass: this.contentDensityClass
                    });
                }
            } else {
                MessageBox.information("Successfully sent to recipients");
            }
        },
        //{CR323
        handleChangeInsToFin: function (oEvent) {
            if (oEvent.getParameters().selectedItem) {
                this.appState.view.insFinVisibleRemark = true;
            } else {
                this.appState.invDoc.header.instFinRemark = "";
                this.appState.view.insFinVisibleRemark = false;
            }
        },
        //}CR323
    });

});