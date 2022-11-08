/* global moment:true */
/* global mobx */
/* global $ */
sap.ui.define([
    "sap/ui/base/ManagedObject",
    "sap/ui/unified/FileUploader",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/ui/export/SpreadSheet",
    "sg/gov/jtc/JTC-InvoiceApp/model/formatter",
    "sg/gov/jtc/JTC-InvoiceApp/controller/TrainingSearch"
], function(ManagedObject, FileUploader, JSONModel, MessageBox, SpreadSheet, formatter,
    TrainingSearch) {
    "use strict";

    return ManagedObject.extend("sg.gov.jtc.JTC-InvoiceApp.controller.TrainingInformation", {
        formatter: formatter,

        constructor: function(oView) {

            this._oView = oView;
            this.controller = this._oView.oController; //06.04.2021 Swami course validate
            this._TrainingSearch = new TrainingSearch();
            this.appState = oView.getController().getOwnerComponent().getModel().getData();
            if (this.appState.invDoc.trainingInfo.length > 0) {
                this.appState.search.trgExists = "Y";
            } else {
                this.appState.search.trgExists = "N";
            }
        },

        exit: function() {

            this._popoverTrainingInformationTemplate.destroy();
            delete this._popoverTrainingInformationTemplate;

            delete this._oView;

            this._TrainingSearch.destroy();
            delete this._TrainingSearch;
            delete this._sInvoiceID;
        },

        open: function(sInvoiceID) {

            return new Promise((resolve) => {
                this.openPromiseResolver = resolve;
                this._sInvoiceID = sInvoiceID;
                if (!this._TrainingDialog) {
                    this._TrainingDialog = sap.ui.xmlfragment(
                        "sg.gov.jtc.JTC-InvoiceApp.view.TrainingInformation", this);
                    this._oView.addDependent(this._TrainingDialog);
                    jQuery.sap.syncStyleClass(this._oView.getController().getOwnerComponent().getContentDensityClass(),
                        this._oView, this._TrainingDialog);
                    const oTable = sap.ui.getCore().byId("jtc-training-info-table");
                    if (oTable) {
                        oTable.addEventDelegate({
                            onAfterRendering: function() {
                                $("span[id*='-imgDel-img']").attr("data-sap-ui-icon-content", "");
                            }
                        });
                    }
                }
                this._TrainingDialog.open();
            });
        },

        handleTrainingTemplate: function(oEvent) {

            sap.ui.jsfragment("jtc.training.template.fragment", {
                createContent: function(oController) {
                    const column1 = "zzcrsname";
                    const column2 = "zzsedateRx";
                    const column3 = "zzedateRx";
                    const column4 = "zzename";

                    const column5 = "zzestcost";
                    const column6 = "zzstatus";
                    const column7 = "zzcrsorg";
                    const column8 = "zzactcost";
                    const column9 = "zzsdf";
                    const column10 = "zzactpenalty";
                    const column11 = "zzapprvcode";

                    const aColumns = [{
                        label: "Course Title",
                        property: column1
                    }, {
                        label: "Start Date",
                        property: column2
                    }, {
                        label: "End Date",
                        property: column3
                    }, {
                        label: "Employee Name",
                        property: column4
                    }, {
                        label: "Approved Course Fees $",
                        property: column5
                    }, {
                        label: "Status",
                        property: column6
                    }, {
                        label: "Organiser",
                        property: column7
                    }, {
                        label: "Actual Course Fees $",
                        property: column8
                    }, {
                        label: "Subsidy (if any) $",
                        property: column9
                    }, {
                        label: "Penalty (if any) $",
                        property: column10
                    }, {
                        label: "Approval Code",
                        property: column11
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
                        K: column11
                    };

                    return new sap.m.Popover({
                        showHeader: false,
                        placement: "Bottom",
                        content: new sap.m.VBox({
                                items: [
                                    new FileUploader(this.createId("uploader-ti"), {
                                        uploadUrl: "",
                                        buttonText: "Upload Training Information",
                                        fileType: "xlsx",
                                        maximumFileSize: 1,
                                        buttonOnly: true,
                                        style: "Transparent",
                                        multiple: false,
                                        icon: "sap-icon://upload",
                                        change: function(e) {
                                            var file = e.getParameter("files") && e
                                                .getParameter("files")[0];
                                            if (file && window.FileReader) {
                                                var reader = new FileReader();
                                                reader.onload = function(event) {
                                                    try {
                                                        var data = new Uint8Array(
                                                            event.target.result
                                                        );
                                                        var workbook = XLSX.read(
                                                            data, {
                                                                type: "array"
                                                            });
                                                        const oExcelData = XLSX
                                                            .utils.sheet_to_json(
                                                                workbook.Sheets[
                                                                    workbook.SheetNames[
                                                                        0]], {
                                                                    header: "A"
                                                                });

                                                        //For each row (except the header) in the excel sheet, create an TRG entry
                                                        const oExcelDataCopy =
                                                            _.drop(oExcelData); //drop the header row
                                                        const
                                                            oInvoiceTrgToAdd =
                                                            _.map(
                                                                oExcelDataCopy,
                                                                (item) => {
                                                                    const step1 =
                                                                        _.mapKeys(
                                                                            item,
                                                                            (
                                                                                value,
                                                                                key
                                                                            ) =>
                                                                            _.get(
                                                                                oColMapping,
                                                                                key,
                                                                                key
                                                                            ));
                                                                    const step2 =
                                                                        _.mapValues(
                                                                            step1,
                                                                            (
                                                                                value
                                                                            ) =>
                                                                            _.toString(
                                                                                value
                                                                            ));

                                                                    return step2;
                                                                });

                                                        const trg = this.appState
                                                            .invDoc
                                                            .trainingInfo;
                                                        const copyTRG = _.cloneDeep(
                                                            mobx.toJS(this.appState
                                                                .invDoc
                                                                .trainingInfo
                                                            ));
                                                        //const newTRG = copyTRG.concat(oInvoiceTrgToAdd);
                                                        const newTRG =
                                                            oInvoiceTrgToAdd;

                                                        //this.appState.setTrainingUpld(newTRG);
                                                        this.appState.setTrainingUpld(
                                                            newTRG);
                                                        this.appState.search.trgExists =
                                                            "Y";

                                                        //Clear the content of the FileUploader
                                                        this._popoverTrainingInformationTemplate
                                                            .getContent()[
                                                                0].getItems()[0]
                                                            .clear();
                                                    } catch (error) {
                                                        MessageBox.error(
                                                            "Failed to read excel file.", {
                                                                styleClass: this
                                                                    .contentDensityClass
                                                            });
                                                    }
                                                }.bind(oController);
                                                reader.readAsArrayBuffer(file);
                                            }
                                            oController._popoverTrainingInformationTemplate
                                                .close();
                                        },
                                        typeMissmatch: function(oEvent) {
                                            MessageBox.error(
                                                `${oEvent.getParameter("fileName")} doesn't seem to be an Excel file.`, {
                                                    styleClass: this.contentDensityClass
                                                });
                                        }
                                    }),
                                    new sap.m.Button(this.createId("btn-down-ti"), {
                                        text: "Download Template",
                                        icon: "sap-icon://download",
                                        type: "Transparent",
                                        press: function(oEvent) {
                                            const aTrainingInfo = this.appState.invDoc
                                                .trainingInfo || [];
                                            const aKeys = aColumns.map(col => col.property);
                                            const aHeaderRow = _.reduce(aColumns, (
                                                result, col) => {
                                                result[col.property] = col.label;
                                                return result;
                                            }, {});
                                            const aTrainingInfoRows = aTrainingInfo
                                                .map(info => _.pick(info, aKeys));
                                            const aTrainingInfoExport = [aHeaderRow,
                                                ...aTrainingInfoRows
                                            ];
                                            const worksheet = XLSX.utils.json_to_sheet(
                                                aTrainingInfoExport, {
                                                    header: aKeys,
                                                    skipHeader: true
                                                });
                                            const workBook = XLSX.utils.book_new();
                                            XLSX.utils.book_append_sheet(workBook,
                                                worksheet,
                                                "Training Information");
                                            XLSX.writeFile(workBook,
                                                "Training Information.xlsx");
                                            this._popoverTrainingInformationTemplate
                                                .close();
                                        }.bind(oController)
                                    })
                                ]
                            }) //.addStyleClass("sapUiContentPadding")
                    }).addStyleClass("jtcRoundActionSheet");
                }
            });

            if (!this._popoverTrainingInformationTemplate) {
                this._popoverTrainingInformationTemplate = sap.ui.jsfragment("jtc.training.template.fragment", this);
                this._oView.addDependent(this._popoverTrainingInformationTemplate);
                jQuery.sap.syncStyleClass(this._oView.getController().getOwnerComponent().getContentDensityClass(),
                    this._oView, this._popoverTrainingInformationTemplate);
            }
            this._popoverTrainingInformationTemplate.openBy(oEvent.getSource());
        },

        handlePopulateAmounts: function() {

            //Handler for auto population of amounts
            let aTrainingInfo = this.appState.invDoc.trainingInfo;
            if (aTrainingInfo.length > 1) {
                aTrainingInfo.forEach(oTrainingInfo => {
                    oTrainingInfo.zzactcost = aTrainingInfo[0].zzactcost;
                    oTrainingInfo.zzsdf = aTrainingInfo[0].zzsdf;
                    oTrainingInfo.zzactpenalty = aTrainingInfo[0].zzactpenalty;
                });
                this.appState.callbackModelRefresh();
            }
        },

        handleAddTrainingItem: function() {

            this._TrainingSearch.open(this._oView, this.appState.invDoc.header.invId)
                .then(aSelectedData => {
                    //Add new instead of completely replacing data
                    let aTrainingInfo = _.cloneDeep(mobx.toJS(this.appState.invDoc.trainingInfo, {
                        detectCycles: false
                    })) || [];
                    aSelectedData.forEach(oTrainingInfo => {
                        const index = _.findIndex(aTrainingInfo, {
                            zzcrsid: oTrainingInfo.zzcrsid,
                            zzpernr: oTrainingInfo.zzpernr
                        });
                        if (index < 0) {
                            aTrainingInfo.push(oTrainingInfo);
                        }
                    });
                    this.appState.invDoc.trainingInfo.replace(aTrainingInfo);
                });
        },

        handleDeleteTrainingItem: function(oEvent) {
            debugger
            //{ D- Swami ITS-46969 23.04.2021
            /*const sPath = oEvent.getParameter("listItem").getBindingContext().getPath();
            const indexToDelete = parseInt(sPath.split("/").pop(), 10);
            this.appState.invDoc.trainingInfo.splice(indexToDelete, 1);*/
            //} D- Swami ITS-46969 23.04.2021

            //{ I- Swami ITS-46969 23.04.2021
            const oTable = sap.ui.getCore().byId("jtc-training-info-table");
            if (oTable._selectAllCheckBox.getSelected() === true) {
                this.appState.invDoc.trainingInfo.clear();
                return;
            } else {
                if (oTable) {
                    var sItems = oTable.getSelectedItems();
                    if (sItems.length === 0) {
                        return;
                    } else {
                        var path;
                        var idx;
                        for (var i = sItems.length - 1; i >= 0; i--) {
                            path = sItems[i].getBindingContext().getPath();
                            idx = parseInt(path.substring(path.lastIndexOf('/') + 1));
                            this.appState.invDoc.trainingInfo.splice(idx, 1);
                        }
                        oTable.removeSelections();
                    }
                }
            }
            //} I- Swami ITS-46969 23.04.2021
        },

        handleCloseTrainingInfo: function() {

            //this._TrainingDialog.close();
            /*if (this.appState.view.roEditMode) {
                const aTrainingInformation = _.cloneDeep(mobx.toJS(this.appState.invDoc.trainingInfo, {detectCycles: false}));
                //swami 12.08.2020 Course fee validated
                if(aTrainingInformation[0].zzactcost >  aTrainingInformation[0].zzestcost){
                    //MessageBox.error("Amount entered exceeds the approved course fee (Course: &, Employee: &).");
                    MessageBox.error("Amount entered exceeds the approved course fee (Course: " + aTrainingInformation[0].zzcrsname + ", \n Employee: " + aTrainingInformation[0].zzename + ")");
                    
                }else{
                this.openPromiseResolver(aTrainingInformation);	
                this._TrainingDialog.close();
                }
            }*/
            //swami 12.08.2020 Course fee validated
            if (this.appState.view.roEditMode) {
                const aTrainingInformation = _.cloneDeep(mobx.toJS(this.appState.invDoc.trainingInfo, {
                    detectCycles: false
                }));

                //swami 06.04.2021 Course fee validated	
                this.controller.oMessageManager.removeAllMessages();
                var aErrors = [];
                var dupcnt;

                if (aTrainingInformation.length > 0) {
                    debugger
                    for (var i = 0; i < aTrainingInformation.length; i++) {
                        if (i > 0) {
                            dupcnt = i - 1;
                        }

                        //1. All blank value
                        if (aTrainingInformation[i].zzactcost === 0 && aTrainingInformation[i].zzsdf === 0 &&
                            aTrainingInformation[i].zzactpenalty === 0
                        ) {
                            var errorMessage =
                                "Specify actual course fee/subsidy/penalty for the selected entry (Course: " +
                                aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                ")";
                            aErrors.push({
                                type: "E",
                                message: errorMessage
                            });
                            //Either course or penalty shd be value and fee + panalty shd not exceed estimation fee
                        } else if ((aTrainingInformation[i].zzactcost > 0 || aTrainingInformation[i].zzsdf > 0) &&
                            aTrainingInformation[i].zzactpenalty > 0
                        ) {
                            errorMessage =
                                "Specify actual course fee/penalty for the selected entry (Course: " +
                                aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                ")";
                            aErrors.push({
                                type: "E",
                                message: errorMessage
                            });
                        }

                        if (aTrainingInformation[i].zzactcost + aTrainingInformation[i].zzactpenalty >
                            aTrainingInformation[i].zzestcost) {
                            errorMessage =
                                "Amount entered exceeds the approved course fee (Course: " +
                                aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                ")";
                            aErrors.push({
                                type: "E",
                                message: errorMessage
                            });
                        }

                        //no check in ecc
                        if ((Number(aTrainingInformation[i].zzactcost) > 0) && aTrainingInformation[i].zzstatus.toUpperCase() ===
                            "CANCELLED") {
                            errorMessage =
                                "Specify actual course fee/penalty for the selected entry (Course: " +
                                aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                ")";
                            aErrors.push({
                                type: "E",
                                message: errorMessage
                            });
                        }

                        if ((Number(aTrainingInformation[i].zzactpenalty) > 0) && aTrainingInformation[i].zzstatus.toUpperCase() !==
                            "CANCELLED") {
                            errorMessage =
                                "Specify actual course fee/penalty for the selected entry (Course: " +
                                aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                ")";
                            aErrors.push({
                                type: "E",
                                message: errorMessage
                            });
                        }

                        //duplciate check
                        if (dupcnt >= 0) {
                            if (aTrainingInformation[i].zzcrsname === aTrainingInformation[dupcnt].zzcrsname &&
                                aTrainingInformation[i].zzename === aTrainingInformation[dupcnt].zzename) {
                                errorMessage =
                                    "Duplicate on selected entry (Course: " +
                                    aTrainingInformation[i].zzcrsname + ", \n Employee: " + aTrainingInformation[i].zzename +
                                    ")";
                                aErrors.push({
                                    type: "E",
                                    message: errorMessage
                                });
                            }
                        }
                    }
                    debugger
                    const aMessages = aErrors;
                    if (aMessages.length > 0) {
                        if (this._oView.getModel("oMessage")) {
                            this._oView.getModel("oMessage").setProperty("/", aMessages);
                            this._oView.oController.onShowValidationErrorMessage(this);
                        }
                    } else {
                        this.openPromiseResolver(aTrainingInformation);
                        this._TrainingDialog.close();
                        // MOD006 - Bandana 31.05- Duplicate Issue
                        this._TrainingDialog.destroy();
                        this._TrainingDialog = null;
                        // MOD006 - Bandana 31.05 - Duplicate Issue
                    }

                } else {
                    if (this.appState.search.trgExists === "Y") {
                        this.appState.search.trgExists = "N";
                        this.openPromiseResolver(aTrainingInformation); //swami 03.10.2020 bug to remove NA	
                    }
                    this._TrainingDialog.close();
                    // MOD006 - Bandana 31.05 - Duplicate Issue
                    this._TrainingDialog.destroy();
                    this._TrainingDialog = null;
                    // MOD006 - Bandana 31.05 - Duplicate Issue
                }
            } else {
                this._TrainingDialog.close();
                // MOD006 - Bandana 31.05 - Duplicate Issue
                this._TrainingDialog.destroy();
                this._TrainingDialog = null;
                // MOD006 - Bandana 31.05 - Duplicate Issue
            }
        }

    });
});